'use client'

import { useState, useEffect, useCallback, createContext, useContext } from 'react'
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react'

// === Types ===
type ToastType = 'success' | 'error' | 'warning' | 'info'

interface Toast {
  id: string
  type: ToastType
  message: string
  duration?: number
}

interface ToastContextType {
  toast: (message: string, type?: ToastType, duration?: number) => void
  success: (message: string) => void
  error: (message: string) => void
  warning: (message: string) => void
  info: (message: string) => void
}

// === Context ===
const ToastContext = createContext<ToastContextType | null>(null)

export function useToast(): ToastContextType {
  const context = useContext(ToastContext)
  if (!context) {
    // Fallback silencioso se usado fora do provider
    return {
      toast: () => {},
      success: () => {},
      error: () => {},
      warning: () => {},
      info: () => {},
    }
  }
  return context
}

// === Icons por tipo ===
const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 size={16} strokeWidth={1.5} className="text-emerald-600" />,
  error: <AlertCircle size={16} strokeWidth={1.5} className="text-rose-600" />,
  warning: <AlertTriangle size={16} strokeWidth={1.5} className="text-amber-600" />,
  info: <Info size={16} strokeWidth={1.5} className="text-blue-600" />,
}

const bgColors: Record<ToastType, string> = {
  success: 'bg-emerald-50 border-emerald-200',
  error: 'bg-rose-50 border-rose-200',
  warning: 'bg-amber-50 border-amber-200',
  info: 'bg-blue-50 border-blue-200',
}

const textColors: Record<ToastType, string> = {
  success: 'text-emerald-800',
  error: 'text-rose-800',
  warning: 'text-amber-800',
  info: 'text-blue-800',
}

// === Provider ===
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback((message: string, type: ToastType = 'info', duration: number = 4000) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`
    setToasts((prev) => [...prev, { id, type, message, duration }])

    if (duration > 0) {
      setTimeout(() => removeToast(id), duration)
    }
  }, [removeToast])

  const contextValue: ToastContextType = {
    toast: addToast,
    success: (msg: string) => addToast(msg, 'success'),
    error: (msg: string) => addToast(msg, 'error', 6000),
    warning: (msg: string) => addToast(msg, 'warning', 5000),
    info: (msg: string) => addToast(msg, 'info'),
  }

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {/* Toast container */}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`
              pointer-events-auto flex items-start gap-2.5 px-3.5 py-3 rounded-lg border shadow-sm
              animate-slide-in-right
              ${bgColors[toast.type]}
            `}
          >
            <span className="shrink-0 mt-0.5">{icons[toast.type]}</span>
            <p className={`text-[13px] flex-1 ${textColors[toast.type]}`}>{toast.message}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className="shrink-0 p-0.5 text-neutral-400 hover:text-neutral-600 rounded"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
