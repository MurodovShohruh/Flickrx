import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { postsApi } from '../api/posts'
import { Post } from '../types'
import PostCard from '../components/post/PostCard'
import { useAuthStore } from '../store/authStore'
import { Link } from 'react-router-dom'

export default function HomePage() {
  const { isAuthenticated } = useAuthStore()
  const [posts, setPosts] = useState<Post[]>([])
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const fetchFeed = useCallback(async (p: number, replace = false) => {
    try {
      p === 1 ? setLoading(true) : setLoadingMore(true)
      const fn = isAuthenticated ? postsApi.getFeed : postsApi.getTrending
      const data = await fn(p)
      setPosts((prev) => (replace ? data.posts : [...prev, ...data.posts]))
      setHasNext(data.has_next)
      setPage(p)
    } catch {
      toast.error('Xato yuz berdi')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    fetchFeed(1, true)
  }, [fetchFeed])

  const handleDelete = async (id: string) => {
    try {
      await postsApi.delete(id)
      setPosts((prev) => prev.filter((p) => p.id !== id))
      toast.success('Post o\'chirildi')
    } catch {
      toast.error('O\'chirishda xato')
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card overflow-hidden animate-pulse">
            <div className="flex items-center gap-3 p-4">
              <div className="w-10 h-10 rounded-full bg-dark-border" />
              <div className="flex-1">
                <div className="h-3 bg-dark-border rounded w-24 mb-2" />
                <div className="h-2 bg-dark-border rounded w-16" />
              </div>
            </div>
            <div className="aspect-square bg-dark-border" />
            <div className="p-4">
              <div className="h-3 bg-dark-border rounded w-32" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="text-6xl mb-4">📭</div>
        <h2 className="text-xl font-bold mb-2">Feed bo'sh</h2>
        <p className="text-white/40 mb-6">
          {isAuthenticated
            ? 'Biror foydalanuvchini follow qiling yoki kontent yuklang'
            : 'Kirish qilib, personallashtirilgan feed ko\'ring'}
        </p>
        {isAuthenticated ? (
          <Link to="/explore" className="btn-primary">
            Explore
          </Link>
        ) : (
          <Link to="/login" className="btn-primary">
            Kirish
          </Link>
        )}
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">
          {isAuthenticated ? 'Feed' : 'Trending'}
        </h1>
        {isAuthenticated && (
          <Link
            to="/explore"
            className="text-primary text-sm font-medium hover:underline"
          >
            Explore →
          </Link>
        )}
      </div>

      {/* Posts */}
      {posts.map((post) => (
        <PostCard key={post.id} post={post} onDelete={handleDelete} />
      ))}

      {/* Load more */}
      {hasNext && (
        <div className="flex justify-center mt-4 mb-8">
          <button
            onClick={() => fetchFeed(page + 1)}
            disabled={loadingMore}
            className="btn-ghost disabled:opacity-50"
          >
            {loadingMore ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Yuklanmoqda...
              </span>
            ) : (
              'Ko\'proq yuklash'
            )}
          </button>
        </div>
      )}
    </div>
  )
}
