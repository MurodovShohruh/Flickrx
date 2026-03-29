import { api } from './axios'

export interface Message {
  id: string
  text: string
  is_mine: boolean
  sender_username: string
  created_at: string
  is_read: boolean
}

export interface Conversation {
  partner: {
    id: string
    username: string
    profile_image: string | null
  }
  last_message: {
    text: string
    created_at: string
    is_mine: boolean
  }
  unread_count: number
}

export const chatApi = {
  getConversations: () =>
    api.get<Conversation[]>('/chat/conversations').then((r) => r.data),

  getMessages: (partnerId: string, page = 1) =>
    api.get<Message[]>(`/chat/messages/${partnerId}?page=${page}`).then((r) => r.data),
}
