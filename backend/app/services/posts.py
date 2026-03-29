from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func, update
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, UploadFile
from app.models import Post, Like, Comment, SavedPost, Notification, User, NotificationType, MediaType, PostStatus
from app.schemas import PostCreate, PostResponse, FeedResponse, CommentCreate
from app.utils.storage import save_file, validate_video, validate_image
import uuid
import subprocess
import logging
from pathlib import Path

logger = logging.getLogger(__name__)


async def upload_post(
    file: UploadFile,
    data: PostCreate,
    current_user: User,
    db: AsyncSession,
) -> PostResponse:
    is_video = file.type.startswith("video/") if hasattr(file, 'type') else file.content_type.startswith("video/")
    if is_video:
        validate_video(file)
        media_type = MediaType.video
        subfolder = "videos"
    else:
        validate_image(file)
        media_type = MediaType.photo
        subfolder = "photos"

    media_url = await save_file(file, subfolder)

    # Video uchun FFmpeg thumbnail
    thumbnail_url = None
    if media_type == MediaType.video:
        try:
            from app.config import settings
            video_path = Path(settings.MEDIA_DIR) / media_url.lstrip('/media/')
            thumb_name = f"{uuid.uuid4().hex}.jpg"
            thumb_dir = Path(settings.MEDIA_DIR) / "thumbnails"
            thumb_dir.mkdir(parents=True, exist_ok=True)
            thumb_path = thumb_dir / thumb_name

            subprocess.run([
                "ffmpeg", "-i", str(video_path),
                "-ss", "00:00:01",
                "-vframes", "1",
                "-q:v", "2",
                str(thumb_path),
                "-y", "-loglevel", "error"
            ], check=True, timeout=30)

            thumbnail_url = f"/media/thumbnails/{thumb_name}"
        except Exception as e:
            logger.warning(f"Thumbnail yaratishda xato: {e}")

    post = Post(
        user_id=current_user.id,
        media_type=media_type,
        media_url=media_url,
        thumbnail_url=thumbnail_url,
        caption=data.caption,
        hashtags=data.hashtags,
        status=PostStatus.published,
    )
    db.add(post)
    await db.flush()
    await db.refresh(post, ["author"])

    return _to_response(post, False, False)


async def get_feed(
    current_user: User,
    db: AsyncSession,
    page: int = 1,
    limit: int = 20,
) -> FeedResponse:
    from app.models import Follow
    offset = (page - 1) * limit

    following_subq = (
        select(Follow.following_id)
        .where(Follow.follower_id == current_user.id)
        .scalar_subquery()
    )

    query = (
        select(Post)
        .options(selectinload(Post.author))
        .where(
            Post.status == PostStatus.published,
            (Post.user_id.in_(following_subq)) | (Post.user_id == current_user.id),
        )
        .order_by(desc(Post.created_at))
        .offset(offset)
        .limit(limit)
    )
    result = await db.execute(query)
    posts = result.scalars().all()

    liked_ids = await _get_liked_ids(current_user.id, [p.id for p in posts], db)
    saved_ids = await _get_saved_ids(current_user.id, [p.id for p in posts], db)

    total_q = await db.execute(
        select(func.count(Post.id)).where(Post.status == PostStatus.published)
    )
    total = total_q.scalar()

    return FeedResponse(
        posts=[_to_response(p, p.id in liked_ids, p.id in saved_ids) for p in posts],
        total=total,
        page=page,
        has_next=(offset + limit) < total,
    )


async def get_trending(db: AsyncSession, page: int = 1, limit: int = 20) -> FeedResponse:
    offset = (page - 1) * limit
    query = (
        select(Post)
        .options(selectinload(Post.author))
        .where(Post.status == PostStatus.published)
        .order_by(desc(Post.likes_count + Post.views_count))
        .offset(offset)
        .limit(limit)
    )
    result = await db.execute(query)
    posts = result.scalars().all()

    total_q = await db.execute(
        select(func.count(Post.id)).where(Post.status == PostStatus.published)
    )
    total = total_q.scalar()

    return FeedResponse(
        posts=[_to_response(p, False, False) for p in posts],
        total=total,
        page=page,
        has_next=(offset + limit) < total,
    )


async def get_post(post_id: uuid.UUID, current_user: User | None, db: AsyncSession) -> PostResponse:
    result = await db.execute(
        select(Post)
        .options(selectinload(Post.author))
        .where(Post.id == post_id, Post.status == PostStatus.published)
    )
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post topilmadi")

    await db.execute(update(Post).where(Post.id == post_id).values(views_count=Post.views_count + 1))

    liked = saved = False
    if current_user:
        liked_ids = await _get_liked_ids(current_user.id, [post.id], db)
        saved_ids = await _get_saved_ids(current_user.id, [post.id], db)
        liked = post.id in liked_ids
        saved = post.id in saved_ids

    return _to_response(post, liked, saved)


async def delete_post(post_id: uuid.UUID, current_user: User, db: AsyncSession):
    result = await db.execute(select(Post).where(Post.id == post_id))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post topilmadi")
    if post.user_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Ruxsat yo'q")
    await db.delete(post)


async def toggle_like(post_id: uuid.UUID, current_user: User, db: AsyncSession) -> dict:
    result = await db.execute(
        select(Like).where(Like.user_id == current_user.id, Like.post_id == post_id)
    )
    like = result.scalar_one_or_none()

    post_result = await db.execute(select(Post).where(Post.id == post_id))
    post = post_result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post topilmadi")

    if like:
        await db.delete(like)
        await db.execute(update(Post).where(Post.id == post_id).values(likes_count=Post.likes_count - 1))
        return {"liked": False}
    else:
        db.add(Like(user_id=current_user.id, post_id=post_id))
        await db.execute(update(Post).where(Post.id == post_id).values(likes_count=Post.likes_count + 1))
        if post.user_id != current_user.id:
            db.add(Notification(
                user_id=post.user_id,
                type=NotificationType.like,
                content=f"@{current_user.username} sizning postingizni like qildi",
                actor_id=current_user.id,
                post_id=post_id,
            ))
        return {"liked": True}


async def add_comment(
    post_id: uuid.UUID,
    data: CommentCreate,
    current_user: User,
    db: AsyncSession,
) -> dict:
    post_result = await db.execute(select(Post).where(Post.id == post_id))
    post = post_result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post topilmadi")

    comment = Comment(user_id=current_user.id, post_id=post_id, text=data.text)
    db.add(comment)
    await db.execute(update(Post).where(Post.id == post_id).values(comments_count=Post.comments_count + 1))

    if post.user_id != current_user.id:
        db.add(Notification(
            user_id=post.user_id,
            type=NotificationType.comment,
            content=f"@{current_user.username} izoh qoldirdi: \"{data.text[:50]}\"",
            actor_id=current_user.id,
            post_id=post_id,
        ))
    return {"message": "Izoh qo'shildi"}


async def toggle_save(post_id: uuid.UUID, current_user: User, db: AsyncSession) -> dict:
    result = await db.execute(
        select(SavedPost).where(SavedPost.user_id == current_user.id, SavedPost.post_id == post_id)
    )
    saved = result.scalar_one_or_none()
    if saved:
        await db.delete(saved)
        return {"saved": False}
    else:
        db.add(SavedPost(user_id=current_user.id, post_id=post_id))
        return {"saved": True}


async def _get_liked_ids(user_id, post_ids, db) -> set:
    if not post_ids:
        return set()
    result = await db.execute(
        select(Like.post_id).where(Like.user_id == user_id, Like.post_id.in_(post_ids))
    )
    return {row[0] for row in result.fetchall()}


async def _get_saved_ids(user_id, post_ids, db) -> set:
    if not post_ids:
        return set()
    result = await db.execute(
        select(SavedPost.post_id).where(SavedPost.user_id == user_id, SavedPost.post_id.in_(post_ids))
    )
    return {row[0] for row in result.fetchall()}


def _to_response(post: Post, is_liked: bool, is_saved: bool) -> PostResponse:
    from app.schemas import PostResponse, UserPublic
    return PostResponse(
        **{c.name: getattr(post, c.name) for c in post.__table__.columns},
        author=UserPublic.model_validate(post.author),
        is_liked=is_liked,
        is_saved=is_saved,
    )
