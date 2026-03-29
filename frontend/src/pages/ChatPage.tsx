import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { chatApi, Message, Conversation } from '../api/chat'
import { useAuthStore } from '../store/authStore'
import Avatar from '../components/ui/Avatar'
import { HiPaperAirplane, HiArrowLeft, HiChatBubbleLeftRight } from 'react-icons/hi2'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

export default function ChatPage() {
  const { partnerId } = useParams<{ partnerId?: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [partner, setPartner] = useState<Conversation['partner'] | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Suhbatlar ro'yxatini yuklash
  useEffect(() => {
    chatApi.getConversations()
      .then(setConversations)
      .catch(() => {})
  }, [partnerId])

  // Partner va xabarlarni yuklash
  useEffect(() => {
    if (!partnerId) return
    setLoading(true)
    chatApi.getMessages(partnerId)
      .then((msgs) => {
        setMessages(msgs)
        scrollToBottom()
      })
      .catch(() => toast.error('Xabarlarni yuklashda xato'))
      .finally(() => setLoading(false))
  }, [partnerId])

  // WebSocket ulanish
  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (!token) return

    const wsUrl = `ws://localhost:8000/api/v1/chat/ws/${token}`
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      // Faqat hozirgi suhbatga tegishli xabarlarni ko'rsatish
      if (
        msg.sender_id === partnerId ||
        msg.receiver_id === partnerId ||
        msg.is_mine
      ) {
        setMessages((prev) => {
          const exists = prev.find((m) => m.id === msg.id)
          if (exists) return prev
          return [...prev, {
            id: msg.id,
            text: msg.text,
            is_mine: msg.is_mine || msg.sender_id === user?.id,
            sender_username: msg.sender_username,
            created_at: msg.created_at,
            is_read: msg.is_read,
          }]
        })
        scrollToBottom()
      }
    }

    ws.onerror = () => {}
    ws.onclose = () => {}

    return () => ws.close()
  }, [partnerId, user?.id])

  // Partner ma'lumotlari
  useEffect(() => {
    if (!partnerId) return
    const conv = conversations.find((c) => c.partner.id === partnerId)
    if (conv) setPartner(conv.partner)
  }, [partnerId, conversations])

  const scrollToBottom = () => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
  }

  const sendMessage = () => {
    if (!text.trim() || !partnerId || !wsRef.current) return
    if (wsRef.current.readyState !== WebSocket.OPEN) {
      toast.error('Ulanish yo\'q, sahifani yangilang')
      return
    }

    wsRef.current.send(JSON.stringify({
      receiver_id: partnerId,
      text: text.trim(),
    }))
    setText('')
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // Suhbatlar ro'yxati (partner tanlanmagan)
  if (!partnerId) {
    return (
      <div>
        <h1 className="text-xl font-bold mb-6">Xabarlar</h1>

        {conversations.length === 0 ? (
          <div className="text-center py-20">
            <HiChatBubbleLeftRight className="text-6xl text-white/20 mx-auto mb-4" />
            <p className="text-white/40 text-sm">Hali hech kim bilan suhbat yo'q</p>
            <p className="text-white/30 text-xs mt-2">
              Kimning profiliga kiring va "Xabar" tugmasini bosing
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {conversations.map((conv) => (
              <Link
                key={conv.partner.id}
                to={`/chat/${conv.partner.id}`}
                className="card p-4 flex items-center gap-3 hover:border-white/15 transition-colors"
              >
                <Avatar user={conv.partner} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="font-semibold text-sm">{conv.partner.username}</p>
                    <p className="text-white/30 text-xs">
                      {formatDistanceToNow(new Date(conv.last_message.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  <p className="text-white/50 text-sm truncate">
                    {conv.last_message.is_mine ? 'Siz: ' : ''}{conv.last_message.text}
                  </p>
                </div>
                {conv.unread_count > 0 && (
                  <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-xs font-bold">{conv.unread_count}</span>
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    )
  }

  // Chat oynasi
  return (
    <div className="flex flex-col h-[calc(100vh-120px)] md:h-[calc(100vh-40px)]">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-dark-border mb-4 flex-shrink-0">
        <button
          onClick={() => navigate('/chat')}
          className="text-white/50 hover:text-white transition-colors"
        >
          <HiArrowLeft className="text-xl" />
        </button>
        {partner && (
          <Link to={`/profile/${partner.username}`} className="flex items-center gap-3 hover:opacity-80">
            <Avatar user={partner} size="sm" />
            <span className="font-semibold">{partner.username}</span>
          </Link>
        )}
      </div>

      {/* Xabarlar */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pb-2">
        {loading ? (
          <div className="flex items-center justify-center py-10">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-white/30 text-sm">Hali xabar yo'q. Birinchi xabarni yuboring!</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.is_mine ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                  msg.is_mine
                    ? 'bg-primary text-white rounded-br-sm'
                    : 'bg-dark-card border border-dark-border rounded-bl-sm'
                }`}
              >
                <p>{msg.text}</p>
                <p className={`text-xs mt-1 ${msg.is_mine ? 'text-white/60' : 'text-white/30'}`}>
                  {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                  {msg.is_mine && (
                    <span className="ml-1">{msg.is_read ? '✓✓' : '✓'}</span>
                  )}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 pt-4 border-t border-dark-border flex-shrink-0">
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Xabar yozing..."
          className="input flex-1 py-2.5"
        />
        <button
          onClick={sendMessage}
          disabled={!text.trim()}
          className="btn-primary px-4 disabled:opacity-50"
        >
          <HiPaperAirplane className="text-lg" />
        </button>
      </div>
    </div>
  )
}
