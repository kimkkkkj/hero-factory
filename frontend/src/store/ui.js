import { create } from 'zustand'
import { cartApi } from '../api'

let toastId = 0

export const useUi = create((set, get) => ({
  toasts: [],
  cartCount: 0,

  toast(message, type = 'info') {
    const id = ++toastId
    set({ toasts: [...get().toasts, { id, message, type }] })
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 3200)
  },

  async loadCartCount() {
    try {
      const { count } = await cartApi.count()
      set({ cartCount: count })
    } catch {
      set({ cartCount: 0 })
    }
  },

  setCartCount(count) {
    set({ cartCount: count })
  },
}))

export const toast = (message, type) => useUi.getState().toast(message, type)
