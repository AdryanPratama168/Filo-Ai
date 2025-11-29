from utils.logger import log
from services.storage_service import download_to_temp, upload_file
from services.ffmpeg_service import cut_clip
from services.db import get_conn, update_ai_job_status
import os
import uuid
import json

def handle_video_render(job: dict):
    job_id = job["jobId"]
    payload = job.get("inputPayload") or {}

    source_storage_path = payload["storagePath"]
    start = int(payload["start"])
    end = int(payload["end"])
    project_id = job["projectId"]
    clip_id = payload["clipId"]

    try:
        log(f"[render] Download source from {source_storage_path}")
        input_local = download_to_temp(source_storage_path)

        output_filename = f"clip-{clip_id}.mp4"
        output_local = os.path.join("/tmp", output_filename)

        cut_clip(input_local, output_local, start, end)

        dest_key = f"projects/{project_id}/clips/{output_filename}"
        upload_file(output_local, dest_key)

        conn = get_conn()
        with conn:
            with conn.cursor() as cur:
                # insert media asset
                cur.execute(
                    """
                    INSERT INTO "MediaAsset"
                        (id, "projectId", type, "storagePath", format, "createdAt")
                    VALUES (gen_random_uuid(), %s, %s, %s, %s, NOW())
                    RETURNING id
                    """,
                    (project_id, "clip", dest_key, "mp4"),
                )
                media_asset_id = cur.fetchone()[0]

                # update clip
                cur.execute(
                    'UPDATE "Clip" SET "mediaAssetId" = %s, status = %s, "updatedAt" = NOW() WHERE id = %s',
                    (media_asset_id, "completed", clip_id),
                )

        update_ai_job_status(job_id, "completed", output_payload={"mediaAssetId": str(media_asset_id)})
        log(f"[render] Completed job {job_id}, asset={media_asset_id}")

    except Exception as e:
        log(f"[render] Error job {job_id}: {e}")
        update_ai_job_status(job_id, "failed", error_message=str(e))
