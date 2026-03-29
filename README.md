# FlickrX Backend

FastAPI + PostgreSQL + Redis + Celery asosidagi ijtimoiy media platformasi.

## Tezkor ishga tushirish

```bash
# 1. Reponi klonlash
git clone https://github.com/yourname/flickrx.git
cd flickrx

# 2. .env fayl yaratish
cp backend/.env.example backend/.env
# .env ichidagi SECRET_KEY ni o'zgartiring!

# 3. Docker bilan ishga tushirish
docker compose up --build

# API tayyor: http://localhost:8000
# Swagger docs: http://localhost:8000/docs
```

## API Endpointlar

### Auth
| Method | URL | Tavsif |
|--------|-----|--------|
| POST | `/api/v1/auth/register` | Ro'yxatdan o'tish |
| POST | `/api/v1/auth/login` | Kirish |
| POST | `/api/v1/auth/refresh` | Token yangilash |
| POST | `/api/v1/auth/logout` | Chiqish |

### Posts
| Method | URL | Tavsif |
|--------|-----|--------|
| POST | `/api/v1/posts/upload` | Kontent yuklash |
| GET | `/api/v1/posts/feed` | Home feed |
| GET | `/api/v1/posts/trending` | Trending |
| GET | `/api/v1/posts/{id}` | Bitta post |
| DELETE | `/api/v1/posts/{id}` | O'chirish |
| POST | `/api/v1/posts/{id}/like` | Like |
| POST | `/api/v1/posts/{id}/comment` | Izoh |
| POST | `/api/v1/posts/{id}/save` | Saqlash |

### Users
| Method | URL | Tavsif |
|--------|-----|--------|
| GET | `/api/v1/users/me` | O'z profili |
| PUT | `/api/v1/users/me` | Profilni yangilash |
| POST | `/api/v1/users/me/avatar` | Rasm o'zgartirish |
| GET | `/api/v1/users/{username}` | Profil ko'rish |
| POST | `/api/v1/users/{id}/follow` | Follow |
| DELETE | `/api/v1/users/{id}/follow` | Unfollow |

### Admin (admin token kerak)
| Method | URL | Tavsif |
|--------|-----|--------|
| GET | `/api/v1/admin/stats` | Statistika |
| GET | `/api/v1/admin/users` | Foydalanuvchilar |
| PATCH | `/api/v1/admin/users/{id}/block` | Bloklash |
| GET | `/api/v1/admin/posts` | Barcha postlar |
| PATCH | `/api/v1/admin/posts/{id}/remove` | O'chirish |

## Loyiha strukturasi

```
backend/
├── app/
│   ├── main.py          # FastAPI app, lifespan, CORS
│   ├── config.py        # .env sozlamalar
│   ├── database.py      # Async SQLAlchemy
│   ├── models.py        # DB jadvallar (User, Post, Like, ...)
│   ├── schemas.py       # Pydantic request/response modellari
│   ├── celery_app.py    # Celery konfiguratsiya
│   ├── routes/
│   │   ├── auth.py      # /auth/* endpointlar
│   │   ├── posts.py     # /posts/* endpointlar
│   │   ├── users.py     # /users/* endpointlar
│   │   └── admin.py     # /admin/* endpointlar
│   ├── services/
│   │   ├── auth.py      # Auth biznes mantiq
│   │   ├── posts.py     # Post biznes mantiq
│   │   └── users.py     # User biznes mantiq
│   ├── tasks/
│   │   └── media_tasks.py  # Celery video processing
│   └── utils/
│       ├── security.py     # JWT, bcrypt
│       ├── dependencies.py # FastAPI Depends
│       └── storage.py      # Fayl saqlash (local/S3)
├── requirements.txt
├── Dockerfile
└── .env.example
```

## Texnologiyalar

- **FastAPI** — async web framework
- **SQLAlchemy 2.0** — async ORM
- **PostgreSQL 16** — asosiy DB
- **Redis 7** — kesh + Celery broker
- **Celery** — fon vazifalar (video qayta ishlash)
- **FFmpeg** — video compress + thumbnail
- **JWT** — access/refresh token (15 daq / 30 kun)
- **bcrypt** — parol hash (rounds: 12)
- **Docker** — konteynerlashtirish

## Muhit o'zgaruvchilari (.env)

```env
DATABASE_URL=postgresql+asyncpg://flickrx:flickrx123@db:5432/flickrx_db
REDIS_URL=redis://redis:6379/0
SECRET_KEY=your-super-secret-key        # MAJBURIY o'zgartiring!
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=30
STORAGE_TYPE=local                       # yoki "s3"
MEDIA_DIR=/app/media
CORS_ORIGINS=http://localhost:3000
```

## Admin foydalanuvchi yaratish

```bash
# Docker container ichida
docker exec -it flickrx_db psql -U flickrx -d flickrx_db

# SQL
UPDATE users SET is_admin = true WHERE email = 'admin@example.com';
```

## Keyingi bosqich — Frontend

Frontend (React + TypeScript) ni ishga tushirish uchun:

```bash
cd frontend
npm install
npm run dev
# http://localhost:5173
```
