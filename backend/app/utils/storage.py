import os
import uuid
import aiofiles
from pathlib import Path
from fastapi import UploadFile
from app.config import settings

ALLOWED_VIDEO = {"video/mp4", "video/webm", "video/quicktime"}
ALLOWED_IMAGE = {"image/jpeg", "image/png", "image/webp"}
MAX_VIDEO_SIZE = 500 * 1024 * 1024   # 500 MB
MAX_IMAGE_SIZE = 10 * 1024 * 1024    # 10 MB


async def save_file_local(file: UploadFile, subfolder: str) -> str:
    """Faylni local storage ga saqlaydi, URL qaytaradi."""
    media_dir = Path(settings.MEDIA_DIR) / subfolder
    media_dir.mkdir(parents=True, exist_ok=True)

    ext = Path(file.filename).suffix.lower()
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = media_dir / filename

    async with aiofiles.open(filepath, "wb") as f:
        content = await file.read()
        await f.write(content)

    return f"/media/{subfolder}/{filename}"


async def save_file(file: UploadFile, subfolder: str) -> str:
    if settings.STORAGE_TYPE == "s3":
        return await _save_to_s3(file, subfolder)
    return await save_file_local(file, subfolder)


async def _save_to_s3(file: UploadFile, subfolder: str) -> str:
    import boto3
    from app.config import settings as s
    s3 = boto3.client("s3")
    ext = Path(file.filename).suffix.lower()
    key = f"{subfolder}/{uuid.uuid4().hex}{ext}"
    content = await file.read()
    s3.put_object(Bucket=s.AWS_BUCKET_NAME, Key=key, Body=content, ContentType=file.content_type)
    return f"https://{s.AWS_BUCKET_NAME}.s3.amazonaws.com/{key}"


def validate_video(file: UploadFile):
    if file.content_type not in ALLOWED_VIDEO:
        raise ValueError(f"Faqat MP4/WebM/MOV formatlar qabul qilinadi")


def validate_image(file: UploadFile):
    if file.content_type not in ALLOWED_IMAGE:
        raise ValueError("Faqat JPEG/PNG/WebP formatlar qabul qilinadi")
