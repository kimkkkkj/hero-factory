import { create } from 'zustand'
import { authApi } from '../api'
import { TOKEN_KEY } from '../api/client'

export const useAuth = create((set, get) => ({
  token: localStorage.getItem(TOKEN_KEY),
  user: null,
  ready: false,

  async init() {
    if (!get().token) {
      set({ ready: true })
      return
    }
    try {
      const user = await authApi.me()
      set({ user, ready: true })
    } catch {
      localStorage.removeItem(TOKEN_KEY)
      set({ token: null, user: null, ready: true })
    }
  },

  setSession({ accessToken, user }) {
    localStorage.setItem(TOKEN_KEY, accessToken)
    set({ token: accessToken, user, ready: true })
  },

  async refresh() {
    if (!get().token) return null
    try {
      const user = await authApi.me()
      set({ user })
      return user
    } catch {
      return null
    }
  },

  patchUser(patch) {
    const user = get().user
    if (user) set({ user: { ...user, ...patch } })
  },

  logout() {
    localStorage.removeItem(TOKEN_KEY)
    set({ token: null, user: null })
  },
}))

export const tierLabel = (user) => (user?.role === 'ADMIN' ? '관리자' : user?.tier === 'SUBSCRIBER' ? '구독회원' : '일반회원')
