from utils.logger import log
from services.storage_service import download_to_temp
from services.db import get_conn, update_ai_job_status
from services.openai_client import client
import json

def handle_transcribe(job: dict):
    job_id = job["jobId"]
    payload = job.get("inputPayload") or {}
    storage_path = payload.get("storagePath")
    project_id = job.get("projectId")

    if not storage_path:
        log(f"[transcribe] No storagePath provided for job {job_id}")
        update_ai_job_status(job_id, "failed", error_message="Missing storagePath")
        return

    try:
        log(f"[transcribe] Downloading from R2: {storage_path}")
        local_file = download_to_temp(storage_path)

        log(f"[transcribe] Calling Whisper for job {job_id}")
        with open(local_file, "rb") as f:
            resp = client.audio.transcriptions.create(
                model="whisper-1",
                file=f,
                response_format="json",
                timestamp_granularities=["word"]
            )

        # resp format (per dok baru) biasanya: text + words[]
        text = resp.text
        words = getattr(resp, "words", []) or []

        conn = get_conn()
        with conn:
            with conn.cursor() as cur:
                # insert subtitle_track
                cur.execute(
                    """
                    INSERT INTO "SubtitleTrack" 
                        (id, "projectId", "source", "status", "rawText", "language", "createdAt", "updatedAt")
                    VALUES (gen_random_uuid(), %s, %s, %s, %s, %s, NOW(), NOW())
                    RETURNING id
                    """,
                    (project_id, "whisper_auto", "ready", text, resp.language if hasattr(resp, "language") else "en"),
                )
                track_id = cur.fetchone()[0]

                # segment simple: 1 segemen per kalimat / atau kita bikin 1 segment besar
                # (nanti bisa kamu refine pakai words)
                cur.execute(
                    """
                    INSERT INTO "SubtitleSegment"
                        (id, "trackId", "startTime", "endTime", text, "wordTimings", "orderIndex", "createdAt")
                    VALUES (gen_random_uuid(), %s, %s, %s, %s, %s, %s, NOW())
                    """,
                    (track_id, 0.0, 9999.0, text, json.dumps(words), 0),
                )

        update_ai_job_status(job_id, "completed", output_payload={"track_id": str(track_id)})
        log(f"[transcribe] Completed job {job_id} track={track_id}")

    except Exception as e:
        log(f"[transcribe] Error job {job_id}: {e}")
        update_ai_job_status(job_id, "failed", error_message=str(e))
        