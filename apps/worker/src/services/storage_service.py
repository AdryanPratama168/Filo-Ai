import os
import boto3
from dotenv import load_dotenv

load_dotenv()

R2_ACCOUNT_ID = os.getenv("R2_ACCOUNT_ID")
R2_ACCESS_KEY_ID = os.getenv("R2_ACCESS_KEY_ID")
R2_SECRET_ACCESS_KEY = os.getenv("R2_SECRET_ACCESS_KEY")
R2_BUCKET_NAME = os.getenv("R2_BUCKET_NAME")

session = boto3.session.Session()
s3 = session.client(
    service_name="s3",
    endpoint_url=f"https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
    aws_access_key_id=R2_ACCESS_KEY_ID,
    aws_secret_access_key=R2_SECRET_ACCESS_KEY,
)

def download_to_temp(storage_path: str) -> str:
    """storage_path = key di bucket, download ke /tmp"""
    local_path = os.path.join("/tmp", os.path.basename(storage_path))
    s3.download_file(R2_BUCKET_NAME, storage_path, local_path)
    return local_path

def upload_file(local_path: str, dest_key: str) -> str:
    s3.upload_file(local_path, R2_BUCKET_NAME, dest_key)
    return dest_key