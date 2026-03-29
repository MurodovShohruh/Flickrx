from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, or_, and_, func, update
from sqlalchemy.orm import selectinload
from uuid import UUID
from app.database import get_db, AsyncSessionLocal
from app.models import ChatMessage, User
from app.utils.dependencies import get_current_user
from app.utils.security import decode_token
import uuid
import json
from datetime import datetime

router = APIRouter(prefix="/chat", tags=["Chat"])

# Online ulanganlar: {user_id: WebSocket}
active_connections: dict[str, WebSocket] = {}


@router.get("/conversations")
async def get_conversations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Barcha suhbatlar ro'yxati (oxirgi xabar bilan)."""
    # Suhbat qilgan barcha foydalanuvchilar
    sent = await db.execute(
        select(ChatMessage.receiver_id)
        .where(ChatMessage.sender_id == current_user.id)
        .distinct()
    )
    received = await db.execute(
        select(ChatMessage.sender_id)
        .where(ChatMessage.receiver_id == current_user.id)
        .distinct()
    )

    partner_ids = set()
    for row in sent.fetchall():
        partner_ids.add(row[0])
    for row in received.fetchall():
        partner_ids.add(row[0])

    conversations = []
    for partner_id in partner_ids:
        # Oxirgi xabar
        last_msg = await db.execute(
            select(ChatMessage)
            .where(
                or_(
                    and_(ChatMessage.sender_id == current_user.id, ChatMessage.receiver_id == partner_id),
                    and_(ChatMessage.sender_id == partner_id, ChatMessage.receiver_id == current_user.id),
                )
            )
            .order_by(desc(ChatMessage.created_at))
            .limit(1)
        )
        msg = last_msg.scalar_one_or_none()

        # Partner ma'lumotlari
        partner = await db.execute(select(User).where(User.id == partner_id))
        partner_user = partner.scalar_one_or_none()

        if msg and partner_user:
            # O'qilmagan xabarlar soni
            unread = await db.execute(
                select(func.count(ChatMessage.id)).where(
                    ChatMessage.sender_id == partner_id,
                    ChatMessage.receiver_id == current_user.id,
                    ChatMessage.is_read == False,
                )
            )
            conversations.append({
                "partner": {
                    "id": str(partner_user.id),
                    "username": partner_user.username,
                    "profile_image": partner_user.profile_image,
                },
                "last_message": {
                    "text": msg.text,
                    "created_at": msg.created_at.isoformat(),
                    "is_mine": str(msg.sender_id) == str(current_user.id),
                },
                "unread_count": unread.scalar(),
            })

    conversations.sort(key=lambda x: x["last_message"]["created_at"], reverse=True)
    return conversations


@router.get("/messages/{partner_id}")
async def get_messages(
    partner_id: UUID,
    page: int = Query(1, ge=1),
    limit: int = Query(30, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Bitta suhbat xabarlari."""
    offset = (page - 1) * limit

    result = await db.execute(
        select(ChatMessage)
        .options(selectinload(ChatMessage.sender))
        .where(
            or_(
                and_(ChatMessage.sender_id == current_user.id, ChatMessage.receiver_id == partner_id),
                and_(ChatMessage.sender_id == partner_id, ChatMessage.receiver_id == current_user.id),
            )
        )
        .order_by(desc(ChatMessage.created_at))
        .offset(offset)
        .limit(limit)
    )
    messages = result.scalars().all()

    # O'qilgan deb belgilash
    await db.execute(
        update(ChatMessage)
        .where(
            ChatMessage.sender_id == partner_id,
            ChatMessage.receiver_id == current_user.id,
            ChatMessage.is_read == False,
        )
        .values(is_read=True)
    )
    await db.commit()

    return [
        {
            "id": str(m.id),
            "text": m.text,
            "is_mine": str(m.sender_id) == str(current_user.id),
            "sender_username": m.sender.username,
            "created_at": m.created_at.isoformat(),
            "is_read": m.is_read,
        }
        for m in reversed(messages)
    ]


@router.websocket("/ws/{token}")
async def websocket_chat(websocket: WebSocket, token: str):
    """WebSocket orqali real-time chat."""
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        await websocket.close(code=4001)
        return

    user_id = payload.get("sub")
    await websocket.accept()
    active_connections[user_id] = websocket

    try:
        while True:
            data = await websocket.receive_text()
            msg_data = json.loads(data)

            receiver_id = msg_data.get("receiver_id")
            text = msg_data.get("text", "").strip()

            if not receiver_id or not text:
                continue

            # DB ga saqlash
            async with AsyncSessionLocal() as db:
                message = ChatMessage(
                    sender_id=uuid.UUID(user_id),
                    receiver_id=uuid.UUID(receiver_id),
                    text=text,
                )
                db.add(message)

                # Sender ma'lumotlari
                sender = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
                sender_user = sender.scalar_one_or_none()
                await db.commit()

                msg_payload = {
                    "id": str(message.id),
                    "text": text,
                    "sender_id": user_id,
                    "receiver_id": receiver_id,
                    "sender_username": sender_user.username if sender_user else "",
                    "created_at": datetime.utcnow().isoformat(),
                    "is_read": False,
                }

            # Qabul qiluvchiga yuborish
            if receiver_id in active_connections:
                try:
                    await active_connections[receiver_id].send_text(json.dumps(msg_payload))
                except Exception:
                    del active_connections[receiver_id]

            # Jo'natuvchiga ham yuborish (o'z ekranida ko'rsin)
            await websocket.send_text(json.dumps({**msg_payload, "is_mine": True}))

    except WebSocketDisconnect:
        if user_id in active_connections:
            del active_connections[user_id]
