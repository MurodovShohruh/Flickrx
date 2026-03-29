import { useState, useEffect } from 'react'
import { postsApi } from '../api/posts'
import { Post } from '../types'
import { Link } from 'react-router-dom'
import { HiMagnifyingGlass, HiPlay, HiXMark } from 'react-icons/hi2'
import VideoThumb from '../components/post/VideoThumb'
import toast from 'react-hot-toast'

export default function ExplorePage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)

  useEffect(() => {
    fetchTrending(1, true)
  }, [])

  const fetchTrending = async (p: number, replace = false) => {
    try {
      setLoading(p === 1)
      const data = await postsApi.getTrending(p)
      setPosts((prev) => (replace ? data.posts : [...prev, ...data.posts]))
      setHasNext(data.has_next)
      setPage(p)
    } catch {
      toast.error('Xato yuz berdi')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (q: string) => {
    setSearchQuery(q)
    if (!q.trim()) {
      fetchTrending(1, true)
      return
    }
    try {
      setSearching(true)
      const data = await postsApi.search(q)
      setPosts(data.posts)
      setHasNext(data.has_next)
    } catch {
      toast.error('Qidiruvda xato')
    } finally {
      setSearching(false)
    }
  }

  const clearSearch = () => {
    setSearchQuery('')
    fetchTrending(1, true)
  }

  if (loading) {
    return (
      <div>
        <h1 className="text-xl font-bold mb-4">Explore</h1>
        <div className="grid grid-cols-3 gap-1 mt-6">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="aspect-square bg-dark-card animate-pulse rounded" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold mb-4">Explore</h1>
        <div className="relative">
          <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 text-lg" />
          <input
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Hashtag yoki kalit so'z..."
            className="input pl-10 pr-10"
          />
          {searchQuery && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white"
            >
              <HiXMark className="text-lg" />
            </button>
          )}
        </div>
      </div>

      {!searchQuery && (
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full">
            🔥 Trending
          </span>
        </div>
      )}

      {searching ? (
        <div className="flex justify-center py-10">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-white/40">
            {searchQuery ? `"${searchQuery}" bo'yicha hech narsa topilmadi` : 'Hech qanday kontent yo\'q'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1">
            {posts.map((post) => (
              <Link
                key={post.id}
                to={`/post/${post.id}`}
                className="relative aspect-square bg-dark-card overflow-hidden group rounded"
              >
                {post.media_type === 'video' ? (
                  <>
                    {post.thumbnail_url ? (
                      <img
                        src={post.thumbnail_url}
                        alt=""
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <VideoThumb src={post.media_url} className="w-full h-full" />
                    )}
                    <div className="absolute top-2 right-2">
                      <HiPlay className="text-white text-lg drop-shadow" />
                    </div>
                  </>
                ) : (
                  <img
                    src={post.media_url}
                    alt=""
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                  <span className="text-white text-sm font-semibold">❤️ {post.likes_count}</span>
                  <span className="text-white text-sm font-semibold">👁 {post.views_count}</span>
                </div>
              </Link>
            ))}
          </div>

          {hasNext && !searchQuery && (
            <div className="flex justify-center mt-6">
              <button onClick={() => fetchTrending(page + 1)} className="btn-ghost">
                Ko'proq yuklash
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
