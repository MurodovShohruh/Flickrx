export interface User {
  id: string
  username: string
  email?: string
  phone?: string
  profile_image: string | null
  bio: string | null
  followers_count: number
  following_count: number
  is_verified: boolean
  is_admin?: boolean
  created_at: string
  posts_count?: number
}

export interface Post {
  id: string
  user_id: string
  media_type: 'video' | 'photo'
  media_url: string
  thumbnail_url: string | null
  caption: string | null
  hashtags: string[] | null
  likes_count: number
  comments_count: number
  views_count: number
  duration_sec: number | null
  status: 'processing' | 'published' | 'removed'
  created_at: string
  author: User
  is_liked: boolean
  is_saved: boolean
}

export interface Comment {
  id: string
  post_id: string
  text: string
  likes_count: number
  created_at: string
  author: User
}

export interface Notification {
  id: string
  type: 'like' | 'comment' | 'follow' | 'post_published' | 'post_removed'
  content: string
  is_read: boolean
  created_at: string
  actor: User | null
}

export interface FeedResponse {
  posts: Post[]
  total: number
  page: number
  has_next: boolean
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface ApiError {
  detail: string
}
