from fastapi import APIRouter, Depends, UploadFile, File, Form, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from uuid import UUID
from app.database import get_db
from app.schemas import PostCreate, PostResponse, FeedResponse, CommentCreate, MessageResponse
from app.services import posts as posts_service
from app.utils.dependencies import get_current_user, get_optional_user
from app.models import User

router = APIRouter(prefix="/posts", tags=["Posts"])


@router.post("/upload", response_model=PostResponse, status_code=201)
async def upload_post(
    file: UploadFile = File(..., description="Video (mp4/webm) yoki foto (jpg/png/webp)"),
    caption: Optional[str] = Form(None),
    hashtags: Optional[str] = Form(None, description="Vergul bilan ajratilgan: #travel,#uz"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Media kontent yuklash."""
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
    """Home feed — following + o'z postlar."""
    return await posts_service.get_feed(current_user, db, page, limit)


@router.get("/trending", response_model=FeedResponse)
async def get_trending(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Trending kontentlar — hamma ko'ra oladi."""
    return await posts_service.get_trending(db, page, limit)


@router.get("/{post_id}", response_model=PostResponse)
async def get_post(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Bitta post."""
    return await posts_service.get_post(post_id, current_user, db)


@router.delete("/{post_id}", response_model=MessageResponse)
async def delete_post(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Postni o'chirish (egasi yoki admin)."""
    await posts_service.delete_post(post_id, current_user, db)
    return {"message": "Post o'chirildi"}


@router.post("/{post_id}/like")
async def toggle_like(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Like bosish / bekor qilish."""
    return await posts_service.toggle_like(post_id, current_user, db)


@router.post("/{post_id}/comment", status_code=201)
async def add_comment(
    post_id: UUID,
    data: CommentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Izoh qo'shish."""
    return await posts_service.add_comment(post_id, data, current_user, db)


@router.post("/{post_id}/save")
async def toggle_save(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Postni saqlash / bekor qilish."""
    return await posts_service.toggle_save(post_id, current_user, db)
