from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas import RegisterRequest, LoginRequest, TokenResponse, RefreshRequest, MessageResponse
from app.services import auth as auth_service
from app.utils.dependencies import get_current_user
from app.models import User

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(data: RegisterRequest, db: AsyncSession = Depends(get_db)):
    """Yangi foydalanuvchi ro'yxatdan o'tkazish."""
    return await auth_service.register_user(data, db)


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Email va parol bilan kirish."""
    return await auth_service.login_user(data, db)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(data: RefreshRequest, db: AsyncSession = Depends(get_db)):
    """Access token yangilash."""
    return await auth_service.refresh_tokens(data.refresh_token, db)


@router.post("/logout", response_model=MessageResponse)
async def logout(
    data: RefreshRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Tizimdan chiqish (refresh token bekor qilish)."""
    await auth_service.logout_user(data.refresh_token, db)
    return {"message": "Muvaffaqiyatli chiqildi"}
