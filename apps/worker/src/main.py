import json
from typing import Optional

from utils.redis_client import redis_client
from utils.logger import log
from jobs.transcribe_job import handle_transcribe
from jobs.clip_suggestion_job import handle_clip_suggestion
from jobs.video_render_job import handle_video_render

QUEUE_WAIT = "bull:ai_jobs_queue:wait"


def dispatch(job: dict) -> None:
    job_type = job.get("jobType") or job.get("name")
    if job_type == "transcribe":
        handle_transcribe(job)
    elif job_type == "clip_suggestion":
        handle_clip_suggestion(job)
    elif job_type == "video_render":
        handle_video_render(job)
    else:
        log(f"[worker] Unknown job type '{job_type}', skipping jobId={job.get('jobId')}")


def fetch_next_job_id(timeout: int = 5) -> Optional[str]:
    """Return the next BullMQ job id from the wait list (blocking)."""
    result = redis_client.blpop(QUEUE_WAIT, timeout=timeout)
    if not result:
        return None

    _, job_id = result
    return job_id.decode() if isinstance(job_id, (bytes, bytearray)) else str(job_id)


def hydrate_job(job_id: str) -> Optional[dict]:
    job_key = f"bull:ai_jobs_queue:{job_id}"
    raw_data = redis_client.hget(job_key, "data")
    if not raw_data:
        return None

    payload = json.loads(raw_data.decode() if isinstance(raw_data, (bytes, bytearray)) else raw_data)
    job_name = redis_client.hget(job_key, "name")
    if job_name:
        payload["name"] = job_name.decode() if isinstance(job_name, (bytes, bytearray)) else job_name
    payload["_jobKey"] = job_key
    payload["_bullId"] = job_id
    return payload


def main() -> None:
    log("Worker started...")

    while True:
        job_id = fetch_next_job_id()
        if not job_id:
            continue

        job = hydrate_job(job_id)
        if not job:
            log(f"[worker] Job payload missing for redisId={job_id}")
            continue

        log(
            f"[worker] Processing jobType={job.get('jobType')} "
            f"projectId={job.get('projectId')} jobId={job.get('jobId')}"
        )
        try:
            dispatch(job)
        except Exception as exc:
            log(f"[worker] Unexpected error for jobId={job.get('jobId')}: {exc}")
        finally:
            job_key = job.get("_jobKey")
            if job_key:
                redis_client.delete(job_key)


if __name__ == "__main__":
    main()
