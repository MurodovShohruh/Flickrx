import { useState, useEffect, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { usersApi } from '../api/users'
import { postsApi } from '../api/posts'
import { useAuthStore } from '../store/authStore'
import { User, Post } from '../types'
import Avatar from '../components/ui/Avatar'
import VideoThumb from '../components/post/VideoThumb'
import { HiPlay, HiPencil, HiCamera, HiChatBubbleLeftRight } from 'react-icons/hi2'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>()
  const navigate = useNavigate()
  const { user: me, setUser } = useAuthStore()
  const [profile, setProfile] = useState<User & { posts_count: number } | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [following, setFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)
  const [editing, setEditing] = useState(false)
  const [bio, setBio] = useState('')
  const avatarRef = useRef<HTMLInputElement>(null)

  const isMe = me?.username === username

  useEffect(() => {
    if (username) loadProfile()
  }, [username])

  const loadProfile = async () => {
    try {
      setLoading(true)
      const data = await usersApi.getProfile(username!)
      setProfile(data)
      setBio(data.bio || '')
      const feed = await postsApi.getTrending(1)
      const userPosts = feed.posts.filter((p) => p.author.username === username)
      setPosts(userPosts)
    } catch {
      toast.error('Profil topilmadi')
    } finally {
      setLoading(false)
    }
  }

  const handleFollow = async () => {
    if (!profile) return
    try {
      setFollowLoading(true)
      if (following) {
        await usersApi.unfollow(profile.id)
        setFollowing(false)
        setProfile((p) => p ? { ...p, followers_count: p.followers_count - 1 } : p)
      } else {
        await usersApi.follow(profile.id)
        setFollowing(true)
        setProfile((p) => p ? { ...p, followers_count: p.followers_count + 1 } : p)
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Xato')
    } finally {
      setFollowLoading(false)
    }
  }

  const handleSaveBio = async () => {
    try {
      const updated = await usersApi.updateProfile({ bio })
      setUser(updated)
      setProfile((p) => p ? { ...p, bio } : p)
      setEditing(false)
      toast.success('Profil yangilandi')
    } catch {
      toast.error('Xato yuz berdi')
    }
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const updated = await usersApi.updateAvatar(file)
      setUser(updated)
      setProfile((p) => p ? { ...p, profile_image: updated.profile_image } : p)
      toast.success('Rasm yangilandi')
    } catch {
      toast.error('Rasm yuklashda xato')
    }
  }

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="flex items-center gap-6 mb-8">
          <div className="w-20 h-20 rounded-full bg-dark-card" />
          <div className="flex-1">
            <div className="h-4 bg-dark-card rounded w-32 mb-3" />
            <div className="h-3 bg-dark-card rounded w-24" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-square bg-dark-card rounded" />
          ))}
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="text-center py-20">
        <p className="text-white/40">Profil topilmadi</p>
        <Link to="/" className="text-primary hover:underline text-sm mt-2 block">
          Bosh sahifaga qaytish
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-start gap-6 mb-6">
        <div className="relative flex-shrink-0">
          <Avatar user={profile} size="lg" />
          {isMe && (
            <>
              <button
                onClick={() => avatarRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary rounded-full flex items-center justify-center"
              >
                <HiCamera className="text-white text-sm" />
              </button>
              <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-xl font-bold">{profile.username}</h1>
            {profile.is_verified && <span className="text-primary text-sm">✓</span>}
          </div>

          <div className="flex gap-6 mb-3 text-sm">
            <div><span className="font-bold">{profile.posts_count ?? 0}</span><span className="text-white/40 ml-1">post</span></div>
            <div><span className="font-bold">{profile.followers_count}</span><span className="text-white/40 ml-1">follower</span></div>
            <div><span className="font-bold">{profile.following_count}</span><span className="text-white/40 ml-1">following</span></div>
          </div>

          {editing ? (
            <div className="flex gap-2 mb-3">
              <input
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Bio yozing..."
                className="input py-1.5 text-sm flex-1"
                maxLength={300}
              />
              <button onClick={handleSaveBio} className="btn-primary py-1.5 px-3 text-sm">Saqlash</button>
              <button onClick={() => setEditing(false)} className="btn-ghost py-1.5 px-3 text-sm">Bekor</button>
            </div>
          ) : (
            profile.bio && <p className="text-sm text-white/70 mb-3">{profile.bio}</p>
          )}

          <div className="flex gap-2">
            {isMe ? (
              <button
                onClick={() => setEditing(true)}
                className="btn-ghost py-1.5 px-4 text-sm flex items-center gap-2"
              >
                <HiPencil className="text-sm" />
                Profilni tahrirlash
              </button>
            ) : (
              <>
                <button
                  onClick={handleFollow}
                  disabled={followLoading}
                  className={`py-1.5 px-6 text-sm rounded-full font-semibold transition-all disabled:opacity-50 ${following ? 'btn-ghost' : 'btn-primary'}`}
                >
                  {following ? 'Unfollow' : 'Follow'}
                </button>
                {me && (
                  <button
                    onClick={() => navigate(`/chat/${profile.id}`)}
                    className="btn-ghost py-1.5 px-4 text-sm flex items-center gap-2"
                  >
                    <HiChatBubbleLeftRight className="text-sm" />
                    Xabar
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-dark-border pt-4">
        {posts.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-3">📷</div>
            <p className="text-white/40 text-sm">{isMe ? 'Hali kontent yuklamagansiz' : 'Post yo\'q'}</p>
            {isMe && (
              <Link to="/upload" className="btn-primary inline-block mt-4 text-sm">
                Birinchi postni yuklash
              </Link>
            )}
          </div>
        ) : (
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
                      <img src={post.thumbnail_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <VideoThumb src={post.media_url} className="w-full h-full" />
                    )}
                    <div className="absolute top-2 right-2">
                      <HiPlay className="text-white text-lg drop-shadow" />
                    </div>
                  </>
                ) : (
                  <img src={post.media_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-white text-sm font-semibold">❤️ {post.likes_count}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
