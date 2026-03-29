from fastapi import APIRouter, Depends, UploadFile, File, Form, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func, or_
from sqlalchemy.orm import selectinload
from typing import Optional
from uuid import UUID
from app.database import get_db
from app.schemas import PostResponse, FeedResponse, CommentCreate, MessageResponse, PostCreate
from app.services import posts as posts_service
from app.utils.dependencies import get_current_user, get_optional_user
from app.models import User, Post, PostStatus

router = APIRouter(prefix="/posts", tags=["Posts"])


@router.post("/create", response_model=PostResponse, status_code=201)
async def upload_post(
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    hashtags: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tags = [t.strip() for t in hashtags.split(",")] if hashtags else None
    data = PostCreate(caption=caption, hashtags=tags)
    return await posts_service.upload_post(file, data, current_user, db)


@router.get("/feed", response_model=FeedResponse)
async def get_feed(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await posts_service.get_feed(current_user, db, page, limit)


@router.get("/trending", response_model=FeedResponse)
async def get_trending(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    return await posts_service.get_trending(db, page, limit)


@router.get("/search", response_model=FeedResponse)
async def search_posts(
    q: str = Query(..., min_length=1),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Hashtag yoki caption bo'yicha qidirish."""
    offset = (page - 1) * limit
    search = q.lstrip('#').lower()

    conditions = or_(
        Post.caption.ilike(f'%{search}%'),
        Post.hashtags.any(search),
    )

    query = (
        select(Post)
        .options(selectinload(Post.author))
        .where(Post.status == PostStatus.published, conditions)
        .order_by(desc(Post.created_at))
        .offset(offset)
        .limit(limit)
    )
    result = await db.execute(query)
    posts = result.scalars().all()

    total_q = await db.execute(
        select(func.count(Post.id)).where(Post.status == PostStatus.published, conditions)
    )
    total = total_q.scalar()

    from app.schemas import UserPublic
    from app.schemas import PostResponse as PR

    def to_resp(p):
        return PR(
            **{c.name: getattr(p, c.name) for c in p.__table__.columns},
            author=UserPublic.model_validate(p.author),
            is_liked=False,
            is_saved=False,
        )

    return FeedResponse(
        posts=[to_resp(p) for p in posts],
        total=total,
        page=page,
        has_next=(offset + limit) < total,
    )


@router.get("/{post_id}", response_model=PostResponse)
async def get_post(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    return await posts_service.get_post(post_id, current_user, db)


@router.delete("/{post_id}", response_model=MessageResponse)
async def delete_post(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await posts_service.delete_post(post_id, current_user, db)
    return {"message": "Post o'chirildi"}


@router.post("/{post_id}/like")
async def toggle_like(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await posts_service.toggle_like(post_id, current_user, db)


@router.post("/{post_id}/comment", status_code=201)
async def add_comment(
    post_id: UUID,
    data: CommentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await posts_service.add_comment(post_id, data, current_user, db)


@router.post("/{post_id}/save")
async def toggle_save(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await posts_service.toggle_save(post_id, current_user, db)
