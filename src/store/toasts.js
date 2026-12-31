import { reactive } from 'vue'

export const toasts = reactive({ list: [] })

let seq = 0

export function toast(message, type = 'success', duration = 3400) {
  const id = ++seq
  toasts.list.push({ id, message, type })
  if (duration > 0) {
    setTimeout(() => dismissToast(id), duration)
  }
  return id
}

toast.success = (m, d) => toast(m, 'success', d)
toast.error = (m, d) => toast(m, 'error', d)
toast.warn = (m, d) => toast(m, 'warn', d)
toast.info = (m, d) => toast(m, 'info', d)

export function dismissToast(id) {
  const i = toasts.list.findIndex((t) => t.id === id)
  if (i >= 0) toasts.list.splice(i, 1)
}
