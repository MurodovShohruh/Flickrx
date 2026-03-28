import subprocess
import os
from pathlib import Path
from app.celery_app import celery_app
from app.config import settings
import logging

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=3)
def process_video(self, post_id: str, video_path: str):
    """
    Video yuklangandan keyin:
    1. Thumbnail olish (1-soniyada kadr)
    2. H.264 ga compress qilish
    3. Post statusini 'published' ga o'zgartirish
    """
    try:
        input_path = Path(settings.MEDIA_DIR) / video_path.lstrip("/media/")
        output_dir = input_path.parent
        stem = input_path.stem

        # 1. Thumbnail yaratish
        thumb_path = output_dir / f"{stem}_thumb.jpg"
        subprocess.run([
            "ffmpeg", "-i", str(input_path),
            "-ss", "00:00:01",
            "-vframes", "1",
            "-q:v", "2",
            str(thumb_path),
            "-y", "-loglevel", "error"
        ], check=True)

        # 2. Video compress (H.264, 1080p max)
        compressed_path = output_dir / f"{stem}_compressed.mp4"
        subprocess.run([
            "ffmpeg", "-i", str(input_path),
            "-vcodec", "libx264",
            "-crf", "23",
            "-preset", "fast",
            "-vf", "scale='min(1920,iw)':'min(1080,ih)':force_original_aspect_ratio=decrease",
            "-acodec", "aac",
            "-b:a", "128k",
            str(compressed_path),
            "-y", "-loglevel", "error"
        ], check=True)

        # 3. Video davomiyligini olish
        result = subprocess.run([
            "ffprobe", "-v", "quiet",
            "-print_format", "json",
            "-show_format",
            str(input_path)
        ], capture_output=True, text=True)

        import json
        info = json.loads(result.stdout)
        duration = int(float(info.get("format", {}).get("duration", 0)))

        # 4. DB yangilash (sync psycopg2 ishlatamiz chunki Celery async emas)
        import psycopg2
        db_url = settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://")
        conn = psycopg2.connect(db_url)
        cur = conn.cursor()

        thumb_url = f"/media/videos/{stem}_thumb.jpg"
        compressed_url = f"/media/videos/{stem}_compressed.mp4"

        cur.execute(
            """UPDATE posts SET
               status = 'published',
               thumbnail_url = %s,
               media_url = %s,
               duration_sec = %s
               WHERE id = %s""",
            (thumb_url, compressed_url, duration, post_id)
        )
        conn.commit()
        cur.close()
        conn.close()

        # Asl faylni o'chirish (ixtiyoriy)
        # os.remove(input_path)

        logger.info(f"Video qayta ishlandi: {post_id}")
        return {"status": "success", "post_id": post_id}

    except subprocess.CalledProcessError as e:
        logger.error(f"FFmpeg xatosi: {e}")
        self.retry(countdown=60)
    except Exception as e:
        logger.error(f"Video qayta ishlashda xato: {e}")
        raise
