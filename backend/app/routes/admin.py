from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update, desc
from uuid import UUID
from app.database import get_db
from app.models import User, Post, PostStatus
from app.schemas import UserPublic, PostResponse, MessageResponse
from app.utils.dependencies import get_current_admin

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/stats")
async def get_stats(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Umumiy statistika."""
    users_count = await db.execute(select(func.count(User.id)))
    posts_count = await db.execute(select(func.count(Post.id)))
    published = await db.execute(
        select(func.count(Post.id)).where(Post.status == PostStatus.published)
    )
    removed = await db.execute(
        select(func.count(Post.id)).where(Post.status == PostStatus.removed)
    )
    return {
        "total_users": users_count.scalar(),
        "total_posts": posts_count.scalar(),
        "published_posts": published.scalar(),
        "removed_posts": removed.scalar(),
    }


@router.get("/users", response_model=list[UserPublic])
async def list_users(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Barcha foydalanuvchilar ro'yxati."""
    offset = (page - 1) * limit
    result = await db.execute(
        select(User).order_by(desc(User.created_at)).offset(offset).limit(limit)
    )
    return [UserPublic.model_validate(u) for u in result.scalars()]


@router.patch("/users/{user_id}/block", response_model=MessageResponse)
async def block_user(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Foydalanuvchini bloklash."""
    await db.execute(
        update(User).where(User.id == user_id).values(is_active=False)
    )
    return {"message": "Foydalanuvchi bloklandi"}


@router.patch("/users/{user_id}/unblock", response_model=MessageResponse)
async def unblock_user(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Blokni ochish."""
    await db.execute(
        update(User).where(User.id == user_id).values(is_active=True)
    )
    return {"message": "Foydalanuvchi blokdan chiqarildi"}


@router.get("/posts", response_model=list[dict])
async def list_all_posts(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    status: str = Query(None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Barcha postlar (moderatsiya uchun)."""
    offset = (page - 1) * limit
    query = select(Post).order_by(desc(Post.created_at)).offset(offset).limit(limit)
    if status:
        query = query.where(Post.status == status)
    result = await db.execute(query)
    posts = result.scalars().all()
    return [
        {
            "id": str(p.id),
            "user_id": str(p.user_id),
            "media_type": p.media_type,
            "caption": p.caption,
            "status": p.status,
            "likes_count": p.likes_count,
            "views_count": p.views_count,
            "created_at": p.created_at.isoformat(),
        }
        for p in posts
    ]


@router.patch("/posts/{post_id}/remove", response_model=MessageResponse)
async def remove_post(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Postni moderatsiya orqali o'chirish."""
    await db.execute(
        update(Post).where(Post.id == post_id).values(status=PostStatus.removed)
    )
    return {"message": "Post o'chirildi (moderatsiya)"}


@router.patch("/posts/{post_id}/restore", response_model=MessageResponse)
async def restore_post(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """O'chirilgan postni tiklash."""
    await db.execute(
        update(Post).where(Post.id == post_id).values(status=PostStatus.published)
    )
    return {"message": "Post tiklandi"}
