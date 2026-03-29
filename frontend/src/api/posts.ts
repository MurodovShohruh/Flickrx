import { api } from './axios'
import { Post, FeedResponse, Comment } from '../types'

export const postsApi = {
  getFeed: (page = 1) =>
    api.get<FeedResponse>(`/posts/feed?page=${page}`).then((r) => r.data),

  getTrending: (page = 1) =>
    api.get<FeedResponse>(`/posts/trending?page=${page}`).then((r) => r.data),

  getPost: (id: string) =>
    api.get<Post>(`/posts/${id}`).then((r) => r.data),

  upload: (formData: FormData) =>
    api.post<Post>('/posts/create', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  delete: (id: string) =>
    api.delete(`/posts/${id}`),

  like: (id: string) =>
    api.post<{ liked: boolean }>(`/posts/${id}/like`).then((r) => r.data),

  comment: (id: string, text: string) =>
    api.post(`/posts/${id}/comment`, { text }),

  getComments: (id: string) =>
    api.get<Comment[]>(`/posts/${id}/comments`).then((r) => r.data),

  save: (id: string) =>
    api.post<{ saved: boolean }>(`/posts/${id}/save`).then((r) => r.data),

  search: (q: string, page = 1) =>
    api.get<FeedResponse>(`/posts/search?q=${encodeURIComponent(q)}&page=${page}`).then((r) => r.data),
}
