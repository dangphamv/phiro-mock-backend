import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

export type ToastTone = 'info' | 'success' | 'error'

interface Toast {
  id: number
  tone: ToastTone
  title: string
  body?: ReactNode
}

type Notify = (toast: Omit<Toast, 'id'>) => void

const ToastContext = createContext<Notify>(() => {})

export const useToast = () => useContext(ToastContext)

const TONE: Record<ToastTone, string> = {
  info: 'border-l-walnut',
  success: 'border-l-sage',
  error: 'border-l-clay',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const notify = useCallback<Notify>(
    (toast) => {
      const id = ++nextId.current
      setToasts((t) => [...t.slice(-3), { ...toast, id }])
      setTimeout(() => dismiss(id), toast.tone === 'error' ? 8000 : 5000)
    },
    [dismiss],
  )

  const value = useMemo(() => notify, [notify])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : undefined}
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-l-4 border-line bg-surface px-4 py-3 shadow-lg [animation:toast-in_.2s_ease-out] ${TONE[t.tone]}`}
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t.title}</p>
              {t.body && <div className="mt-0.5 text-sm text-muted">{t.body}</div>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="-m-1 rounded p-1 text-muted hover:text-ink"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
