import { api } from './axios'
import { User, Notification } from '../types'

export const usersApi = {
  getProfile: (username: string) =>
    api.get<User & { posts_count: number }>(`/users/${username}`).then((r) => r.data),

  updateProfile: (data: { bio?: string; phone?: string }) =>
    api.put<User>('/users/me', data).then((r) => r.data),

  updateAvatar: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post<User>('/users/me/avatar', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data)
  },

  follow: (userId: string) =>
    api.post(`/users/${userId}/follow`).then((r) => r.data),

  unfollow: (userId: string) =>
    api.delete(`/users/${userId}/follow`).then((r) => r.data),

  getFollowers: (userId: string) =>
    api.get<User[]>(`/users/${userId}/followers`).then((r) => r.data),

  getFollowing: (userId: string) =>
    api.get<User[]>(`/users/${userId}/following`).then((r) => r.data),

  getNotifications: () =>
    api.get<Notification[]>('/users/me/notifications').then((r) => r.data),
}
