from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional
from datetime import datetime
from uuid import UUID
from app.models import MediaType, PostStatus, NotificationType, OAuthProvider
import re


# ---------- Auth ----------

class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    phone: Optional[str] = None

    @field_validator("username")
    @classmethod
    def username_alphanumeric(cls, v):
        if not re.match(r"^[a-zA-Z0-9_]+$", v):
            raise ValueError("Faqat harf, raqam va _ ishlatish mumkin")
        return v.lower()


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class OAuthRequest(BaseModel):
    token: str  # Google/Facebook/Apple token


# ---------- User ----------

class UserPublic(BaseModel):
    id: UUID
    username: str
    profile_image: Optional[str] = None
    bio: Optional[str] = None
    followers_count: int
    following_count: int
    is_verified: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UserMe(UserPublic):
    email: str
    phone: Optional[str] = None
    is_admin: bool


class UpdateProfileRequest(BaseModel):
    bio: Optional[str] = Field(None, max_length=300)
    phone: Optional[str] = None


# ---------- Post ----------

class PostCreate(BaseModel):
    caption: Optional[str] = Field(None, max_length=2200)
    hashtags: Optional[list[str]] = None

    @field_validator("hashtags")
    @classmethod
    def clean_hashtags(cls, v):
        if v:
            return [tag.lstrip("#").lower() for tag in v]
        return v


class PostResponse(BaseModel):
    id: UUID
    user_id: UUID
    media_type: MediaType
    media_url: str
    thumbnail_url: Optional[str] = None
    caption: Optional[str] = None
    hashtags: Optional[list[str]] = None
    likes_count: int
    comments_count: int
    views_count: int
    duration_sec: Optional[int] = None
    status: PostStatus
    created_at: datetime
    author: UserPublic
    is_liked: bool = False
    is_saved: bool = False

    model_config = {"from_attributes": True}


class FeedResponse(BaseModel):
    posts: list[PostResponse]
    total: int
    page: int
    has_next: bool


# ---------- Comment ----------

class CommentCreate(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)


class CommentResponse(BaseModel):
    id: UUID
    post_id: UUID
    text: str
    likes_count: int
    created_at: datetime
    author: UserPublic

    model_config = {"from_attributes": True}


# ---------- Notification ----------

class NotificationResponse(BaseModel):
    id: UUID
    type: NotificationType
    content: str
    is_read: bool
    created_at: datetime
    actor: Optional[UserPublic] = None

    model_config = {"from_attributes": True}


# ---------- Generic ----------

class MessageResponse(BaseModel):
    message: str
    success: bool = True


class PaginationParams(BaseModel):
    page: int = Field(1, ge=1)
    limit: int = Field(20, ge=1, le=50)
