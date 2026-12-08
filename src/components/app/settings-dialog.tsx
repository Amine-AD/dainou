import { useEffect, useRef } from "react"

import {
  ArrowSquareOut,
  CloudCheck,
  DownloadSimple,
  HardDrive,
  UploadSimple,
  X,
} from "@phosphor-icons/react"

import { GoogleGlyph } from "@/components/app/google-glyph"
import type { StorageKind } from "@/hooks/use-bookmarks"
import { formatSavedAt } from "@/lib/bookmarks/format"
import { cn } from "@/lib/utils"

interface SettingsDialogProps {
  storageKind: StorageKind
  syncLabel: string
  syncTone: "ok" | "busy" | "error"
  lastSyncedAt: number | null
  configured: boolean
  connecting: boolean
  onClose: () => void
  onConnect: () => void
  onDisconnect: () => void
  onExport: () => void
  onImport: (text: string) => Promise<void>
}

const TONE_CLASS = {
  ok: "bg-success",
  busy: "bg-[#E7A93B]",
  error: "bg-destructive",
} as const

const ROW_BUTTON =
  "flex h-10 items-center justify-center gap-1.5 rounded-[10px] border border-border bg-white text-[11.5px] font-bold text-foreground transition-colors hover:bg-secondary"

export function SettingsDialog({
  storageKind,
  syncLabel,
  syncTone,
  lastSyncedAt,
  configured,
  connecting,
  onClose,
  onConnect,
  onDisconnect,
  onExport,
  onImport,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const dialog = dialogRef.current

    dialog?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab" || !dialog) return

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0)

      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      const within = dialog.contains(active)

      if (event.shiftKey) {
        if (!within || active === first || active === dialog) {
          event.preventDefault()
          last.focus()
        }
      } else if (!within || active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      if (
        previouslyFocused instanceof HTMLElement &&
        previouslyFocused !== document.body &&
        previouslyFocused.isConnected
      ) {
        previouslyFocused.focus()
      }
    }
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const text = await file.text()
    event.target.value = ""
    await onImport(text)
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[rgba(17,17,19,0.34)] backdrop-blur-[2px] min-[600px]:items-center min-[600px]:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
        className="animate-fade-up max-h-[92dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[20px] border border-border bg-card p-5 shadow-[0_30px_80px_rgba(17,17,19,0.28)] outline-none min-[600px]:rounded-[18px] min-[600px]:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="settings-title"
              className="text-[18px] font-extrabold tracking-[-0.025em]"
            >
              Settings
            </h2>
            <p className="mt-0.5 text-[11.5px] font-medium text-muted-foreground">
              Storage, sync, and your data.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-border bg-[#FAFAFB] p-3.5">
          <div className="flex items-start gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-white text-primary">
              {storageKind === "drive" ? (
                <CloudCheck size={18} weight="bold" />
              ) : (
                <HardDrive size={18} weight="bold" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-bold">
                {storageKind === "drive" ? "Google Drive" : "Demo storage"}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                {storageKind === "drive"
                  ? "Bookmarks sync to the app data folder in your Google account."
                  : "Bookmarks are saved in this browser only. Connect Google to keep them in your account."}
              </p>
            </div>
          </div>

          {storageKind === "demo" ? (
            <>
              <button
                type="button"
                onClick={onConnect}
                disabled={!configured || connecting}
                className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] bg-primary text-[11.5px] font-bold text-white shadow-[0_5px_14px_rgba(59,108,246,0.2)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <GoogleGlyph />
                {connecting ? "Connecting…" : "Connect Google"}
              </button>
              {!configured ? (
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
                  Add{" "}
                  <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">
                    VITE_GOOGLE_CLIENT_ID
                  </code>{" "}
                  to enable Google sign-in.
                </p>
              ) : null}
            </>
          ) : (
            <button
              type="button"
              onClick={onDisconnect}
              className={cn(ROW_BUTTON, "mt-3 w-full !text-[#B14A4A]")}
            >
              Disconnect Google
            </button>
          )}
        </div>

        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5">
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              TONE_CLASS[syncTone],
            )}
          />
          <span className="text-[11.5px] font-semibold">{syncLabel}</span>
          <span className="ml-auto text-[10.5px] font-medium text-muted-foreground">
            {lastSyncedAt ? `Saved ${formatSavedAt(lastSyncedAt)}` : "Not yet saved"}
          </span>
        </div>

        <div className="mt-4">
          <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.09em] text-[#7A7A84] uppercase">
            Your data
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onExport} className={ROW_BUTTON}>
              <DownloadSimple size={14} weight="bold" />
              Export JSON
            </button>
            <label className={cn(ROW_BUTTON, "cursor-pointer")}>
              <UploadSimple size={14} weight="bold" />
              Import JSON
              <input
                type="file"
                accept="application/json,.json"
                onChange={(event) => {
                  void handleFile(event)
                }}
                className="sr-only"
              />
            </label>
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
            Exports include deleted items so merges stay consistent across
            devices.
          </p>
        </div>

        <div className="mt-5 flex items-center gap-2 border-t border-border pt-4">
          <a
            href="https://www.buymeacoffee.com"
            target="_blank"
            rel="noreferrer"
            className="flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-[11.5px] font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            Buy me a coffee
            <ArrowSquareOut size={12} weight="bold" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto h-9 rounded-[10px] bg-primary px-4 text-[12px] font-bold text-white shadow-[0_5px_14px_rgba(59,108,246,0.22)] transition hover:brightness-105 active:translate-y-px"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
