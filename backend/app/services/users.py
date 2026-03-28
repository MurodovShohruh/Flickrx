from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, func
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, UploadFile
from app.models import User, Follow, Post, Notification, NotificationType, PostStatus
from app.schemas import UserPublic, UpdateProfileRequest
from app.utils.storage import save_file, validate_image
import uuid


async def get_profile(username: str, db: AsyncSession) -> dict:
    result = await db.execute(select(User).where(User.username == username, User.is_active == True))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi")

    # Post soni
    post_count = await db.execute(
        select(func.count(Post.id)).where(Post.user_id == user.id, Post.status == PostStatus.published)
    )
    return {
        **UserPublic.model_validate(user).model_dump(),
        "posts_count": post_count.scalar(),
    }


async def update_profile(
    current_user: User,
    data: UpdateProfileRequest,
    db: AsyncSession,
) -> UserPublic:
    update_data = data.model_dump(exclude_unset=True)
    if update_data:
        await db.execute(
            update(User).where(User.id == current_user.id).values(**update_data)
        )
        await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


async def update_avatar(
    current_user: User,
    file: UploadFile,
    db: AsyncSession,
) -> UserPublic:
    validate_image(file)
    url = await save_file(file, "avatars")
    await db.execute(update(User).where(User.id == current_user.id).values(profile_image=url))
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


async def follow_user(
    target_id: uuid.UUID,
    current_user: User,
    db: AsyncSession,
) -> dict:
    if target_id == current_user.id:
        raise HTTPException(status_code=400, detail="O'zingizni follow qila olmaysiz")

    target = await db.execute(select(User).where(User.id == target_id))
    target_user = target.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi")

    existing = await db.execute(
        select(Follow).where(
            Follow.follower_id == current_user.id,
            Follow.following_id == target_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Allaqachon follow qilgansiz")

    db.add(Follow(follower_id=current_user.id, following_id=target_id))

    # Sanagichlarni yangilash
    await db.execute(update(User).where(User.id == current_user.id).values(following_count=User.following_count + 1))
    await db.execute(update(User).where(User.id == target_id).values(followers_count=User.followers_count + 1))

    db.add(Notification(
        user_id=target_id,
        type=NotificationType.follow,
        content=f"@{current_user.username} sizni follow qildi",
        actor_id=current_user.id,
    ))

    return {"message": "Follow qilindi", "following": True}


async def unfollow_user(
    target_id: uuid.UUID,
    current_user: User,
    db: AsyncSession,
) -> dict:
    result = await db.execute(
        select(Follow).where(
            Follow.follower_id == current_user.id,
            Follow.following_id == target_id,
        )
    )
    follow = result.scalar_one_or_none()
    if not follow:
        raise HTTPException(status_code=404, detail="Follow topilmadi")

    await db.delete(follow)
    await db.execute(update(User).where(User.id == current_user.id).values(following_count=User.following_count - 1))
    await db.execute(update(User).where(User.id == target_id).values(followers_count=User.followers_count - 1))

    return {"message": "Unfollow qilindi", "following": False}


async def get_followers(user_id: uuid.UUID, db: AsyncSession, page: int = 1, limit: int = 20) -> list:
    offset = (page - 1) * limit
    result = await db.execute(
        select(User)
        .join(Follow, Follow.follower_id == User.id)
        .where(Follow.following_id == user_id)
        .offset(offset)
        .limit(limit)
    )
    return [UserPublic.model_validate(u) for u in result.scalars()]


async def get_following(user_id: uuid.UUID, db: AsyncSession, page: int = 1, limit: int = 20) -> list:
    offset = (page - 1) * limit
    result = await db.execute(
        select(User)
        .join(Follow, Follow.following_id == User.id)
        .where(Follow.follower_id == user_id)
        .offset(offset)
        .limit(limit)
    )
    return [UserPublic.model_validate(u) for u in result.scalars()]


async def get_notifications(current_user: User, db: AsyncSession) -> list:
    from app.models import Notification
    from app.schemas import NotificationResponse
    result = await db.execute(
        select(Notification)
        .options(selectinload(Notification.user))
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
    )
    notifs = result.scalars().all()
    # Barchasini o'qilgan deb belgilash
    await db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read == False)
        .values(is_read=True)
    )
    return notifs
