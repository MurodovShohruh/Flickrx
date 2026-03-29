import { useState, useEffect } from 'react'
import { usersApi } from '../api/users'
import { Notification } from '../types'
import { formatDistanceToNow } from 'date-fns'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

const icons: Record<Notification['type'], string> = {
  like: '❤️',
  comment: '💬',
  follow: '👤',
  post_published: '✅',
  post_removed: '🚫',
}

export default function NotificationsPage() {
  const [notifs, setNotifs] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    usersApi.getNotifications()
      .then(setNotifs)
      .catch(() => toast.error('Xato yuz berdi'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card p-4 flex items-center gap-3 animate-pulse">
            <div className="w-10 h-10 rounded-full bg-dark-border" />
            <div className="flex-1">
              <div className="h-3 bg-dark-border rounded w-48 mb-2" />
              <div className="h-2 bg-dark-border rounded w-24" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (notifs.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="text-5xl mb-4">🔔</div>
        <h2 className="text-lg font-bold mb-2">Bildirishnoma yo'q</h2>
        <p className="text-white/40 text-sm">Yangi faoliyat bo'lganda bu yerda ko'rinadi</p>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Bildirishnomalar</h1>

      <div className="flex flex-col gap-2">
        {notifs.map((notif) => (
          <div
            key={notif.id}
            className={`card p-4 flex items-center gap-3 ${
              !notif.is_read ? 'border-primary/30 bg-primary/5' : ''
            }`}
          >
            {/* Icon */}
            <div className="w-10 h-10 rounded-full bg-dark-border flex items-center justify-center text-lg flex-shrink-0">
              {notif.actor ? (
                <div className="w-full h-full rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-primary font-bold text-sm">
                    {notif.actor.username[0].toUpperCase()}
                  </span>
                </div>
              ) : (
                icons[notif.type]
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-sm">
                {notif.actor && (
                  <Link
                    to={`/profile/${notif.actor.username}`}
                    className="font-semibold hover:underline mr-1"
                  >
                    @{notif.actor.username}
                  </Link>
                )}
                {notif.content}
              </p>
              <p className="text-white/30 text-xs mt-0.5">
                {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
              </p>
            </div>

            {/* Unread dot */}
            {!notif.is_read && (
              <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
