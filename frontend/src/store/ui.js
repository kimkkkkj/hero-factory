import { create } from 'zustand'
let toastId = 0

export const useUi = create((set, get) => ({
  toasts: [],

  toast(message, type = 'info') {
    const id = ++toastId
    set({ toasts: [...get().toasts, { id, message, type }] })
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 3200)
  },
}))

export const toast = (message, type) => useUi.getState().toast(message, type)
