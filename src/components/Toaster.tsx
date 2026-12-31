import { X } from 'lucide-react'
import { closeToast, useToasts } from '../lib/toast'

export function Toaster() {
  const toasts = useToasts()
  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-96">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex w-full items-start justify-between gap-3 rounded-xs border-l-4 bg-deep px-4 py-3 shadow-xl ${
            toast.kind === 'error' ? 'border-danger' : 'border-step'
          }`}
        >
          <span className="leading-snug">{toast.text}</span>
          <button type="button" aria-label="Close" onClick={() => closeToast(toast.id)}>
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
