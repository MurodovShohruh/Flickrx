import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { postsApi } from '../api/posts'
import { Post } from '../types'
import PostCard from '../components/post/PostCard'
import toast from 'react-hot-toast'

export default function PostDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (id) {
      postsApi.getPost(id)
        .then(setPost)
        .catch(() => toast.error('Post topilmadi'))
        .finally(() => setLoading(false))
    }
  }, [id])

  const handleDelete = async (postId: string) => {
    try {
      await postsApi.delete(postId)
      toast.success('Post o\'chirildi')
      navigate('/')
    } catch {
      toast.error('O\'chirishda xato')
    }
  }

  if (loading) {
    return (
      <div className="card overflow-hidden animate-pulse">
        <div className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-full bg-dark-border" />
          <div className="flex-1">
            <div className="h-3 bg-dark-border rounded w-24 mb-2" />
            <div className="h-2 bg-dark-border rounded w-16" />
          </div>
        </div>
        <div className="aspect-square bg-dark-border" />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="text-center py-20">
        <p className="text-white/40 mb-4">Post topilmadi</p>
        <Link to="/" className="text-primary hover:underline">
          Bosh sahifaga qaytish
        </Link>
      </div>
    )
  }

  return (
    <div>
      <button
        onClick={() => navigate(-1)}
        className="text-white/40 hover:text-white text-sm mb-4 flex items-center gap-1 transition-colors"
      >
        ← Orqaga
      </button>
      <PostCard post={post} onDelete={handleDelete} />
    </div>
  )
}
