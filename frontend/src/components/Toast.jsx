import React, { useCallback, useEffect, useState } from 'react'

/**
 * Toast - simple, non-blocking toast notification.
 * Usage with the hook:
 *   const { toast, showToast, hideToast } = useToast()
 *   showToast('Saved!', 'success')
 *   <Toast toast={toast} onClose={hideToast} />
 */
const TONES = {
  info: 'border-sky-300 bg-sky-50 text-sky-900',
  success: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  error: 'border-rose-300 bg-rose-50 text-rose-900',
  warning: 'border-amber-300 bg-amber-50 text-amber-900'
}

const ICONS = {
  info: 'ℹ️',
  success: '✅',
  error: '⚠️',
  warning: '⚠️'
}

export function useToast() {
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() })
  }, [])

  const hideToast = useCallback(() => setToast(null), [])

  return { toast, showToast, hideToast }
}

export default function Toast({ toast, onClose, duration = 3500 }) {
  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => onClose && onClose(), duration)
    return () => clearTimeout(id)
  }, [toast, duration, onClose])

  if (!toast) return null

  const tone = TONES[toast.type] || TONES.info
  const icon = ICONS[toast.type] || ICONS.info

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div
        key={toast.id}
        className={`animate-float pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl border px-4 py-3 shadow-3d-lg ${tone}`}
      >
        <span aria-hidden="true">{icon}</span>
        <p className="text-sm font-medium">{toast.message}</p>
        <button
          type="button"
          onClick={onClose}
          className="ml-1 shrink-0 rounded-full px-1 text-current opacity-60 transition hover:opacity-100"
          aria-label="Dismiss notification"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
