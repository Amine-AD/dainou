import {
  CaretDown,
  List,
  MagnifyingGlass,
  Plus,
  WarningCircle,
  X,
} from "@phosphor-icons/react"

import { categoryMeta } from "@/lib/bookmarks/categories"
import { formatShortDate, plural } from "@/lib/bookmarks/format"
import type { Bookmark, Category } from "@/lib/bookmarks/types"
import { getDomain, getInitial } from "@/lib/bookmarks/url"
import { cn } from "@/lib/utils"

interface BookmarkListProps {
  bookmarks: Bookmark[]
  total: number
  selectedId: string | null
  loading: boolean
  loadError: string | null
  query: string
  category: Category | "all"
  online: boolean
  syncError: string | null
  searchRef: React.RefObject<HTMLInputElement | null>
  onRetryLoad: () => void
  onRetrySync: () => void
  onQueryChange: (value: string) => void
  onClearFilters: () => void
  onSelect: (id: string) => void
  onAdd: () => void
  onOpenSidebar: () => void
}

function SkeletonRows() {
  return (
    <div className="space-y-1.5" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="flex gap-2.5 rounded-[11px] p-2">
          <div className="size-[52px] shrink-0 animate-pulse rounded-[9px] bg-secondary" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3 w-3/4 animate-pulse rounded bg-secondary" />
            <div className="h-2.5 w-1/2 animate-pulse rounded bg-secondary" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function BookmarkList({
  bookmarks,
  total,
  selectedId,
  loading,
  loadError,
  query,
  category,
  online,
  syncError,
  searchRef,
  onRetryLoad,
  onRetrySync,
  onQueryChange,
  onClearFilters,
  onSelect,
  onAdd,
  onOpenSidebar,
}: BookmarkListProps) {
  const trimmedQuery = query.trim()
  const countLabel =
    total === 0
      ? "No bookmarks yet"
      : bookmarks.length === total
        ? plural(total, "bookmark")
        : `${bookmarks.length} of ${total} bookmarks`

  let emptyTitle = "A quiet shelf"
  let emptyBody = "Add your first link and it will live here."
  let emptyAction = "Add bookmark"
  let emptyHandler = onAdd

  if (total > 0 && trimmedQuery) {
    emptyTitle = `No matches for “${trimmedQuery}”`
    emptyBody = "Try a different word, or clear the search."
    emptyAction = "Clear search"
    emptyHandler = onClearFilters
  } else if (total > 0 && category !== "all") {
    emptyTitle = `Nothing in ${category}`
    emptyBody = "This category is waiting for its first bookmark."
    emptyAction = "Show all bookmarks"
    emptyHandler = onClearFilters
  } else if (total > 0) {
    emptyTitle = "Nothing to show"
    emptyBody = "Clear your filters to see everything again."
    emptyAction = "Clear filters"
    emptyHandler = onClearFilters
  }

  return (
    <section
      aria-label="Bookmarks"
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(17,17,19,0.04)]"
    >
      <div className="border-b border-border px-4 pt-3.5 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation"
            className="grid size-[38px] shrink-0 place-items-center rounded-[10px] border border-border bg-white text-foreground transition-colors hover:bg-secondary min-[901px]:hidden"
          >
            <List size={17} />
          </button>

          <label className="flex h-[38px] min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-transparent bg-secondary px-3 transition-colors focus-within:border-primary/40 focus-within:bg-accent/60">
            <MagnifyingGlass
              size={15}
              className="shrink-0 text-[#8A8A93]"
            />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search bookmarks"
              aria-label="Search bookmarks"
              className="w-full bg-transparent text-[12.5px] font-medium text-foreground outline-none placeholder:text-[#8A8A93]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => onQueryChange("")}
                aria-label="Clear search"
                className="grid size-5 shrink-0 place-items-center rounded-full text-[#8A8A93] transition-colors hover:bg-white hover:text-foreground"
              >
                <X size={11} weight="bold" />
              </button>
            ) : null}
          </label>

          <button
            type="button"
            onClick={onAdd}
            aria-label="Add bookmark"
            className="flex h-[38px] shrink-0 items-center gap-1.5 rounded-[10px] bg-primary px-3 text-[12.5px] font-bold text-white shadow-[0_5px_14px_rgba(59,108,246,0.25)] transition hover:brightness-105 active:translate-y-px"
          >
            <Plus size={15} weight="bold" />
            <span className="max-[420px]:hidden">Add</span>
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-between px-0.5">
          <span className="text-[11px] font-bold text-muted-foreground">
            {countLabel}
          </span>
          <span className="flex items-center gap-1 text-[10.5px] font-semibold text-[#9A9AA3]">
            Newest
            <CaretDown size={10} weight="bold" />
          </span>
        </div>
      </div>

      {!online ? (
        <div className="mx-2.5 mt-2 rounded-lg bg-[#FFF6D6] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#7A5B00]">
          Offline — changes are saved on this device.
        </div>
      ) : null}

      {syncError ? (
        <div className="mx-2.5 mt-2 flex items-center gap-2 rounded-lg bg-destructive/8 px-2.5 py-1.5 text-[10.5px] font-semibold text-destructive">
          <WarningCircle size={13} className="shrink-0" />
          <span className="truncate">Couldn’t sync your last change.</span>
          <button
            type="button"
            onClick={onRetrySync}
            className="ml-auto shrink-0 text-[10.5px] font-bold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      ) : null}

      <div className="pane-scroll min-h-0 flex-1 overflow-y-auto p-2.5">
        {loading ? (
          <SkeletonRows />
        ) : loadError ? (
          <div className="grid place-items-center px-6 py-16 text-center">
            <div className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
              <WarningCircle size={22} />
            </div>
            <p className="mt-3 text-[14px] font-bold">
              Couldn’t load your bookmarks
            </p>
            <p className="mt-1 max-w-[230px] text-[12px] leading-relaxed text-muted-foreground">
              {loadError}
            </p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="mt-4 h-9 rounded-[10px] bg-primary px-3.5 text-[12px] font-bold text-white transition hover:brightness-105"
            >
              Try again
            </button>
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="animate-fade-up grid place-items-center px-6 py-16 text-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-accent text-2xl">
              {trimmedQuery ? "🔍" : category !== "all" ? "🗂️" : "🔖"}
            </div>
            <p className="mt-3 text-[14px] font-bold">{emptyTitle}</p>
            <p className="mt-1 max-w-[220px] text-[12px] leading-relaxed text-muted-foreground">
              {emptyBody}
            </p>
            <button
              type="button"
              onClick={emptyHandler}
              className="mt-4 h-9 rounded-[10px] bg-primary px-3.5 text-[12px] font-bold text-white transition hover:brightness-105"
            >
              {emptyAction}
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            {bookmarks.map((bookmark) => {
              const meta = categoryMeta(bookmark.category)
              const selected = bookmark.id === selectedId
              return (
                <button
                  key={bookmark.id}
                  type="button"
                  onClick={() => onSelect(bookmark.id)}
                  aria-pressed={selected}
                  className={cn(
                    "animate-drop-in group flex w-full items-start gap-2.5 rounded-[11px] p-2 text-left transition-colors",
                    selected ? "bg-accent" : "hover:bg-[#F7F7F9]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="grid size-[52px] shrink-0 place-items-center overflow-hidden rounded-[9px] text-[21px] font-extrabold tracking-[-0.04em] text-[#5B5B66]"
                    style={{ background: meta.gradient }}
                  >
                    {bookmark.image ? (
                      <img
                        src={bookmark.image}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      getInitial(bookmark.title)
                    )}
                  </span>

                  <span className="min-w-0 flex-1 pt-0.5">
                    <span
                      className={cn(
                        "line-clamp-2 block text-[13px] leading-[1.3] font-semibold tracking-[-0.01em]",
                        selected ? "text-[#12214A]" : "text-foreground",
                      )}
                    >
                      {bookmark.title}
                    </span>
                    <span className="mt-1 flex min-w-0 items-center gap-1.5 text-[10.5px] font-medium text-muted-foreground">
                      <span className="truncate">
                        {getDomain(bookmark.url)}
                      </span>
                      <span className="size-0.5 shrink-0 rounded-full bg-[#C9C9CF]" />
                      <span className="shrink-0">
                        {formatShortDate(bookmark.createdAt)}
                      </span>
                    </span>
                    {bookmark.tags.length > 0 ? (
                      <span className="mt-1.5 flex flex-wrap gap-1">
                        {bookmark.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-[#F2F2F5] px-1.5 py-0.5 text-[9px] font-bold text-[#7A7A84]"
                          >
                            {tag}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>

                  <span
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-[12px]"
                  >
                    {meta.emoji}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
