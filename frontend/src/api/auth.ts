import { api } from './axios'
import { TokenResponse, User } from '../types'

export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post<TokenResponse>('/auth/register', data).then((r) => r.data),

  login: (data: { email: string; password: string }) =>
    api.post<TokenResponse>('/auth/login', data).then((r) => r.data),

  logout: (refresh_token: string) =>
    api.post('/auth/logout', { refresh_token }),

  getMe: () =>
    api.get<User>('/users/me').then((r) => r.data),
}
