from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import logging
import os

from app.config import settings
from app.database import create_tables
from app.routes import auth, posts, users, admin

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("FlickrX backend ishga tushmoqda...")
    await create_tables()
    os.makedirs(settings.MEDIA_DIR, exist_ok=True)
    logger.info("Database jadvallar tayyor ✓")
    yield
    # Shutdown
    logger.info("FlickrX backend to'xtatilmoqda...")


app = FastAPI(
    title="FlickrX API",
    description="FlickrX ijtimoiy media platformasi backend API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(auth.router, prefix="/api/v1")
app.include_router(posts.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")

# Media fayllarga statik kirish
if os.path.exists(settings.MEDIA_DIR):
    app.mount("/media", StaticFiles(directory=settings.MEDIA_DIR), name="media")


@app.get("/", tags=["Health"])
async def root():
    return {
        "service": "FlickrX API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "ok"}


# Global xato handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Kutilmagan xato: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Server xatosi yuz berdi"},
    )
