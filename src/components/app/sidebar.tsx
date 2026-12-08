import { useEffect, useState } from "react"

import {
  BookmarkSimple,
  GearSix,
  X,
} from "@phosphor-icons/react"

import { GoogleGlyph } from "@/components/app/google-glyph"
import { Logo } from "@/components/app/logo"
import type { StorageKind } from "@/hooks/use-bookmarks"
import type { Category, CategoryMeta } from "@/lib/bookmarks/types"
import { cn } from "@/lib/utils"

interface CategoryCount {
  meta: CategoryMeta
  count: number
}

interface SidebarProps {
  total: number
  categories: CategoryCount[]
  tags: Array<[string, number]>
  activeCategory: Category | "all"
  activeTag: string | null
  syncLabel: string
  syncTone: "ok" | "busy" | "error"
  storageKind: StorageKind
  connecting: boolean
  open: boolean
  onClose: () => void
  onAll: () => void
  onCategory: (category: Category) => void
  onTag: (tag: string) => void
  onRetry: () => void
  onSettings: () => void
  onConnect: () => void
}

const TONE_CLASS = {
  ok: "bg-success",
  busy: "bg-[#E7A93B]",
  error: "bg-destructive",
} as const

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-2.5 pt-4 pb-1.5 text-[9.5px] font-extrabold tracking-[0.11em] text-[#9A9AA3] uppercase">
      {children}
    </p>
  )
}

export function Sidebar({
  total,
  categories,
  tags,
  activeCategory,
  activeTag,
  syncLabel,
  syncTone,
  storageKind,
  connecting,
  open,
  onClose,
  onAll,
  onCategory,
  onTag,
  onRetry,
  onSettings,
  onConnect,
}: SidebarProps) {
  const [isNarrow, setIsNarrow] = useState(false)

  useEffect(() => {
    const query = window.matchMedia("(max-width: 900px)")
    const update = () => setIsNarrow(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])

  return (
    <aside
      aria-label="Navigation"
      inert={!open && isNarrow}
      className={cn(
        "fixed inset-y-[10px] left-[10px] z-40 flex w-[min(286px,84vw)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_rgba(17,17,19,0.18)] transition-transform duration-300 ease-[var(--ease-soft)]",
        "min-[901px]:static min-[901px]:inset-auto min-[901px]:z-auto min-[901px]:w-auto min-[901px]:translate-x-0 min-[901px]:rounded-2xl min-[901px]:shadow-[0_1px_2px_rgba(17,17,19,0.04)]",
        open ? "translate-x-0" : "-translate-x-[calc(100%+24px)]",
      )}
    >
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-2">
        <Logo />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[15px] font-extrabold tracking-[-0.025em]">
              Dainou
            </span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[8.5px] font-extrabold tracking-[0.08em] uppercase",
                storageKind === "drive"
                  ? "bg-success-soft text-success"
                  : "bg-secondary text-[#8A8A93]",
              )}
            >
              {storageKind === "drive" ? "Drive" : "Demo"}
            </span>
          </div>
          <p className="text-[10.5px] font-medium text-muted-foreground">
            bookmarks, kept
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="ml-auto grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground min-[901px]:hidden"
        >
          <X size={16} />
        </button>
      </div>

      <div className="pane-scroll min-h-0 flex-1 overflow-y-auto px-2.5 pb-2">
        <button
          type="button"
          onClick={onAll}
          className={cn(
            "flex w-full items-center gap-2 rounded-[9px] px-2.5 py-[7px] text-left text-[12.5px] font-semibold transition-colors",
            activeCategory === "all"
              ? "bg-accent text-[#1D3E9E]"
              : "text-[#3F3F46] hover:bg-secondary",
          )}
        >
          <BookmarkSimple
            size={15}
            weight={activeCategory === "all" ? "fill" : "regular"}
            className="shrink-0"
          />
          <span>All bookmarks</span>
          <span
            className={cn(
              "ml-auto text-[10.5px] font-bold",
              activeCategory === "all"
                ? "text-primary/80"
                : "text-muted-foreground",
            )}
          >
            {total}
          </span>
        </button>

        <SectionLabel>Categories</SectionLabel>
        <div className="space-y-0.5">
          {categories.map(({ meta, count }) => {
            const active = activeCategory === meta.name
            return (
              <button
                key={meta.name}
                type="button"
                onClick={() => onCategory(meta.name)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-[9px] px-2.5 py-[6px] text-left text-[12.5px] font-semibold transition-colors",
                  active
                    ? "bg-accent text-[#1D3E9E]"
                    : "text-[#3F3F46] hover:bg-secondary",
                )}
              >
                <span aria-hidden="true" className="w-[15px] shrink-0 text-[12px]">
                  {meta.emoji}
                </span>
                <span>{meta.name}</span>
                <span
                  className={cn(
                    "ml-auto text-[10.5px] font-bold",
                    active ? "text-primary/80" : "text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {tags.length > 0 ? (
          <>
            <SectionLabel>Tags</SectionLabel>
            <div className="flex flex-wrap gap-1.5 px-1.5 pb-1">
              {tags.map(([tag]) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTag(tag)}
                  className={cn(
                    "rounded-full px-2 py-1 text-[10px] font-bold transition-colors",
                    activeTag === tag
                      ? "bg-accent text-primary"
                      : "bg-[#F4F4F6] text-[#6E6E76] hover:bg-[#ECECF0] hover:text-foreground",
                  )}
                >
                  #{tag}
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>

      <div className="border-t border-border px-3 py-2.5">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-[#5F5F68]">
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              TONE_CLASS[syncTone],
            )}
          />
          <span className="truncate">{syncLabel}</span>
          {syncTone === "error" ? (
            <button
              type="button"
              onClick={onRetry}
              className="ml-auto shrink-0 text-[10.5px] font-bold text-destructive hover:underline"
            >
              Retry
            </button>
          ) : null}
        </div>

        {storageKind === "demo" ? (
          <button
            type="button"
            onClick={onConnect}
            disabled={connecting}
            className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-[9px] border border-border bg-white text-[11px] font-bold text-foreground transition-colors hover:bg-secondary disabled:opacity-60"
          >
            <GoogleGlyph />
            {connecting ? "Connecting…" : "Connect Google"}
          </button>
        ) : null}

        <button
          type="button"
          onClick={onSettings}
          className="mt-1 flex h-9 w-full items-center gap-2 rounded-[9px] px-2.5 text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <GearSix size={16} />
          Settings
        </button>
      </div>
    </aside>
  )
}
