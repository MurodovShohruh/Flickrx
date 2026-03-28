from fastapi import APIRouter, Depends, UploadFile, File, Query
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID
from app.database import get_db
from app.schemas import UserPublic, UserMe, UpdateProfileRequest, MessageResponse, NotificationResponse
from app.services import users as users_service
from app.utils.dependencies import get_current_user
from app.models import User

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserMe)
async def get_me(current_user: User = Depends(get_current_user)):
    """O'z profili."""
    return current_user


@router.put("/me", response_model=UserPublic)
async def update_profile(
    data: UpdateProfileRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Profil yangilash."""
    return await users_service.update_profile(current_user, data, db)


@router.post("/me/avatar", response_model=UserPublic)
async def update_avatar(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Profil rasmini o'zgartirish."""
    return await users_service.update_avatar(current_user, file, db)


@router.get("/me/notifications", response_model=list[NotificationResponse])
async def get_notifications(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """O'qilmagan bildirishnomalar."""
    return await users_service.get_notifications(current_user, db)


@router.get("/{username}", response_model=dict)
async def get_profile(username: str, db: AsyncSession = Depends(get_db)):
    """Foydalanuvchi profili (hamma ko'ra oladi)."""
    return await users_service.get_profile(username, db)


@router.post("/{user_id}/follow", response_model=dict)
async def follow(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Follow qilish."""
    return await users_service.follow_user(user_id, current_user, db)


@router.delete("/{user_id}/follow", response_model=dict)
async def unfollow(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Unfollow qilish."""
    return await users_service.unfollow_user(user_id, current_user, db)


@router.get("/{user_id}/followers", response_model=list[UserPublic])
async def get_followers(
    user_id: UUID,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Followerlar ro'yxati."""
    return await users_service.get_followers(user_id, db, page, limit)


@router.get("/{user_id}/following", response_model=list[UserPublic])
async def get_following(
    user_id: UUID,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Following ro'yxati."""
    return await users_service.get_following(user_id, db, page, limit)
