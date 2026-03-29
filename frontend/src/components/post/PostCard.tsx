import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import {
  HiHeart, HiOutlineHeart,
  HiChatBubbleOvalLeft,
  HiArrowUpTray,
  HiBookmark, HiOutlineBookmark,
} from 'react-icons/hi2'
import { Post } from '../../types'
import { postsApi } from '../../api/posts'
import { useAuthStore } from '../../store/authStore'
import Avatar from '../ui/Avatar'
import toast from 'react-hot-toast'

interface Props {
  post: Post
  onDelete?: (id: string) => void
}

export default function PostCard({ post, onDelete }: Props) {
  const { user, isAuthenticated } = useAuthStore()
  const [liked, setLiked] = useState(post.is_liked)
  const [saved, setSaved] = useState(post.is_saved)
  const [likesCount, setLikesCount] = useState(post.likes_count)
  const [showComment, setShowComment] = useState(false)
  const [commentText, setCommentText] = useState('')

  const handleLike = async () => {
    if (!isAuthenticated) return toast.error('Kirish kerak')
    setLiked((p) => !p)
    setLikesCount((p) => (liked ? p - 1 : p + 1))
    try {
      await postsApi.like(post.id)
    } catch {
      setLiked((p) => !p)
      setLikesCount((p) => (liked ? p + 1 : p - 1))
    }
  }

  const handleSave = async () => {
    if (!isAuthenticated) return toast.error('Kirish kerak')
    setSaved((p) => !p)
    try {
      await postsApi.save(post.id)
    } catch {
      setSaved((p) => !p)
    }
  }

  const handleComment = async () => {
    if (!commentText.trim()) return
    try {
      await postsApi.comment(post.id, commentText)
      setCommentText('')
      setShowComment(false)
      toast.success('Izoh qo\'shildi')
    } catch {
      toast.error('Xato yuz berdi')
    }
  }

  const handleShare = () => {
    navigator.clipboard.writeText(`${window.location.origin}/post/${post.id}`)
    toast.success('Havola nusxalandi!')
  }

  const isOwner = user?.id === post.user_id

  return (
    <div className="card mb-4 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <Link
          to={`/profile/${post.author.username}`}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <Avatar user={post.author} size="md" />
          <div>
            <p className="font-semibold text-sm">{post.author.username}</p>
            <p className="text-white/40 text-xs">
              {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
            </p>
          </div>
        </Link>
        {isOwner && onDelete && (
          <button
            onClick={() => onDelete(post.id)}
            className="text-white/30 hover:text-red-400 text-xs transition-colors"
          >
            O'chirish
          </button>
        )}
      </div>

      {/* Media */}
      <div className="relative bg-dark-card aspect-square">
        {post.media_type === 'video' ? (
          <video
            src={post.media_url}
            poster={post.thumbnail_url || undefined}
            controls
            className="w-full h-full object-cover"
            preload="metadata"
          />
        ) : (
          <img
            src={post.media_url}
            alt={post.caption || ''}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        )}

        {/* Processing badge */}
        {post.status === 'processing' && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-sm text-white/70">Qayta ishlanmoqda...</p>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <button
              onClick={handleLike}
              className={`flex items-center gap-1.5 transition-all active:scale-90 ${
                liked ? 'text-red-500' : 'text-white/60 hover:text-white'
              }`}
            >
              {liked ? <HiHeart className="text-2xl" /> : <HiOutlineHeart className="text-2xl" />}
              <span className="text-sm font-medium">{likesCount}</span>
            </button>

            <button
              onClick={() => setShowComment((p) => !p)}
              className="flex items-center gap-1.5 text-white/60 hover:text-white transition-colors"
            >
              <HiChatBubbleOvalLeft className="text-2xl" />
              <span className="text-sm font-medium">{post.comments_count}</span>
            </button>

            <button
              onClick={handleShare}
              className="text-white/60 hover:text-white transition-colors"
            >
              <HiArrowUpTray className="text-2xl" />
            </button>
          </div>

          <button
            onClick={handleSave}
            className={`transition-all active:scale-90 ${
              saved ? 'text-primary' : 'text-white/60 hover:text-white'
            }`}
          >
            {saved ? <HiBookmark className="text-2xl" /> : <HiOutlineBookmark className="text-2xl" />}
          </button>
        </div>

        {/* Caption */}
        {post.caption && (
          <p className="text-sm mb-2">
            <Link
              to={`/profile/${post.author.username}`}
              className="font-semibold mr-2 hover:underline"
            >
              {post.author.username}
            </Link>
            {post.caption}
          </p>
        )}

        {/* Hashtags */}
        {post.hashtags && post.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {post.hashtags.map((tag) => (
              <Link
                key={tag}
                to={`/explore?tag=${tag}`}
                className="text-primary text-sm hover:underline"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {/* Views */}
        <p className="text-white/30 text-xs">{post.views_count} ta ko'rildi</p>
      </div>

      {/* Comment input */}
      {showComment && isAuthenticated && (
        <div className="px-4 pb-4 flex gap-2">
          <input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleComment()}
            placeholder="Izoh yozing..."
            className="input py-2 text-sm"
          />
          <button
            onClick={handleComment}
            className="btn-primary py-2 px-4 text-sm"
          >
            Yuborish
          </button>
        </div>
      )}
    </div>
  )
}
