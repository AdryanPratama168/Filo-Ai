import os
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

def get_conn():
    return psycopg2.connect(DATABASE_URL)

def update_ai_job_status(job_id: str, status: str, output_payload=None, error_message=None):
    conn = get_conn()
    try:
        with conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    UPDATE "AiJob"
                    SET status = %s,
                        "outputPayload" = COALESCE(%s, "outputPayload"),
                        "errorMessage" = %s,
                        "finishedAt" = NOW()
                    WHERE id = %s
                    """,
                    (status, output_payload, error_message, job_id),
                )
    finally:
        conn.close()
