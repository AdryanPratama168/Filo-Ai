from utils.logger import log
from services.db import get_conn, update_ai_job_status
from services.openai_client import client
import json

PROMPT = """
You are an assistant that suggests 5 engaging short clips from a long video transcript.

Return JSON ONLY with this format:
[
  {"start": 12, "end": 45, "title": "Hook moment", "score": 0.92},
  ...
]
Transcript:
"""

def handle_clip_suggestion(job: dict):
    job_id = job["jobId"]
    payload = job.get("inputPayload") or {}
    project_id = job.get("projectId")
    track_id = payload.get("subtitleTrackId")

    try:
        conn = get_conn()
        with conn:
            with conn.cursor() as cur:
                # ambil transcript
                cur.execute(
                    'SELECT "rawText" FROM "SubtitleTrack" WHERE id = %s',
                    (track_id,),
                )
                row = cur.fetchone()
                if not row:
                    raise Exception("SubtitleTrack not found")
                transcript = row[0]

        log(f"[clip] Calling GPT for job {job_id}")
        completion = client.responses.create(
            model="gpt-5.1-mini",
            input=PROMPT + transcript[:10000],  # limit panjang
            response_format={"type": "json_object"},
        )

        raw = completion.output[0].content[0].text
        clips = json.loads(raw)  # pastikan sudah array

        conn = get_conn()
        with conn:
            with conn.cursor() as cur:
                for idx, c in enumerate(clips):
                    cur.execute(
                        """
                        INSERT INTO "Clip"
                            (id, "projectId", "sourceVideoId", "mediaAssetId", title,
                             "startTime", "endTime", "aiScore", status, metadata,
                             "createdAt", "updatedAt")
                        VALUES (gen_random_uuid(), %s, %s, NULL, %s,
                                %s, %s, %s, %s, %s,
                                NOW(), NOW())
                        """,
                        (
                            project_id,
                            payload.get("sourceVideoId"),
                            c.get("title") or f"Clip {idx+1}",
                            int(c["start"]),
                            int(c["end"]),
                            float(c.get("score", 0.5)),
                            "draft",
                            json.dumps({"from": "gpt_clip_suggestion"}),
                        ),
                    )

        update_ai_job_status(job_id, "completed", output_payload={"clips": clips})
        log(f"[clip] Completed job {job_id}, created {len(clips)} clips")

    except Exception as e:
        log(f"[clip] Error job {job_id}: {e}")
        update_ai_job_status(job_id, "failed", error_message=str(e))
