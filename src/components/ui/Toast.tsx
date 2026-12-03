import { useMemo, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useApp } from '../../lib/store'
import { cn } from '../../lib/utils'

const kindMeta = {
  success: { icon: CheckCircle2, color: 'text-green', border: 'border-green/25' },
  error: { icon: XCircle, color: 'text-rose', border: 'border-rose/25' },
  warning: { icon: AlertTriangle, color: 'text-amber', border: 'border-amber/25' },
  info: { icon: Info, color: 'text-cyan', border: 'border-cyan/25' },
}

export function ToastHost() {
  const { toasts, dismissToast } = useApp()

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[220] flex w-[min(360px,calc(100vw-2.5rem))] flex-col gap-2">
      {toasts.map((toast) => {
        const meta = kindMeta[toast.kind]
        const Icon = meta.icon
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border bg-surface/95 p-3.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,.9)] backdrop-blur-xl animate-page-in',
              meta.border,
            )}
          >
            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', meta.color)} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-ink">{toast.title}</div>
              {toast.description && (
                <div className="mt-0.5 text-[11px] leading-5 text-muted">{toast.description}</div>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-faint transition hover:text-ink"
              aria-label="关闭提示"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

export function useCopy() {
  return useMemo(
    () => async (text: string) => {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        return false
      }
    },
    [],
  )
}

export function IconHint({ children }: { children: ReactNode }) {
  return <span className="text-faint">{children}</span>
}