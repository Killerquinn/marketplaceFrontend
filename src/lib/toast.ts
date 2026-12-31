import { useSyncExternalStore } from 'react'

export interface Toast {
  id: number
  text: string
  kind: 'info' | 'error'
}

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()

function set(next: Toast[]) {
  toasts = next
  listeners.forEach((notify) => notify())
}

export function showToast(text: string, kind: Toast['kind'] = 'info') {
  // The same message twice in a row says nothing new.
  if (toasts.some((toast) => toast.text === text)) return
  const id = nextId++
  set([...toasts, { id, text, kind }])
  setTimeout(() => closeToast(id), 5000)
}

export function showError(error: unknown) {
  showToast(error instanceof Error ? sentence(error.message) : 'Something went wrong', 'error')
}

export function closeToast(id: number) {
  set(toasts.filter((toast) => toast.id !== id))
}

export function sentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => toasts,
  )
}
