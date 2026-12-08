import { useEffect } from "react"

export interface ToastAction {
  label: string
  onAction: () => void
}

export interface ToastData {
  id: number
  message: string
  action?: ToastAction
}

export function Toast({
  data,
  onDismiss,
}: {
  data: ToastData | null
  onDismiss: () => void
}) {
  useEffect(() => {
    if (!data) return
    const timer = window.setTimeout(onDismiss, data.action ? 5200 : 2400)
    return () => window.clearTimeout(timer)
  }, [data, onDismiss])

  if (!data) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-in fixed bottom-[22px] left-1/2 z-[80] flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-3 rounded-xl bg-[#111113] py-2.5 pr-2.5 pl-3.5 text-[12.5px] font-medium text-[#F7F7F8] shadow-[0_18px_44px_rgba(17,17,19,0.28)]"
    >
      <span className="truncate">{data.message}</span>
      {data.action ? (
        <button
          type="button"
          onClick={() => {
            data.action?.onAction()
            onDismiss()
          }}
          className="shrink-0 rounded-md px-2 py-1 text-[12px] font-bold text-[#9DB6FF] transition-colors hover:bg-white/10 hover:text-white"
        >
          {data.action.label}
        </button>
      ) : null}
    </div>
  )
}
