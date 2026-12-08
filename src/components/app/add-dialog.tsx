import { useEffect, useRef, useState } from "react"

import { Check, Plus, X } from "@phosphor-icons/react"

import type { NewBookmarkInput } from "@/hooks/use-bookmarks"
import type { Bookmark, Category, CategoryMeta } from "@/lib/bookmarks/types"
import { normalizeUrl } from "@/lib/bookmarks/url"
import { cn } from "@/lib/utils"

interface AddDialogProps {
  categories: CategoryMeta[]
  onClose: () => void
  onSave: (input: NewBookmarkInput) => Promise<Bookmark | null>
}

const INPUT_CLASS =
  "w-full rounded-[9px] border border-border bg-white px-3 py-2.5 text-[12.5px] font-medium text-foreground outline-none transition placeholder:text-[#A6A6AE] focus:border-primary focus:ring-[3px] focus:ring-primary/15"

function FieldLabel({
  children,
  htmlFor,
}: {
  children: React.ReactNode
  htmlFor: string
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[10px] font-extrabold tracking-[0.09em] text-[#7A7A84] uppercase"
    >
      {children}
    </label>
  )
}

export function AddDialog({ categories, onClose, onSave }: AddDialogProps) {
  const [url, setUrl] = useState("")
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<Category>(
    categories[0]?.name ?? "Design",
  )
  const [tags, setTags] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const urlRef = useRef<HTMLInputElement>(null)
  const closeTimer = useRef<number | null>(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement
    return () => {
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
    const focusTimer = window.setTimeout(() => urlRef.current?.focus(), 40)

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener("keydown", onKeyDown)
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
    }
  }, [onClose])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || saved) return

    const normalized = normalizeUrl(url)
    if (!normalized) {
      setError("Enter a link, like example.com/article.")
      return
    }

    setSaving(true)
    setError(null)
    const bookmark = await onSave({
      url: normalized,
      title,
      category,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    })

    if (!bookmark) {
      setSaving(false)
      setError("Couldn’t save that bookmark. Try again.")
      return
    }

    setSaved(true)
    closeTimer.current = window.setTimeout(onClose, 480)
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[rgba(17,17,19,0.34)] backdrop-blur-[2px] min-[600px]:items-center min-[600px]:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-title"
        className="animate-fade-up max-h-[92dvh] w-full max-w-[470px] overflow-y-auto rounded-t-[20px] border border-border bg-card p-5 shadow-[0_30px_80px_rgba(17,17,19,0.28)] min-[600px]:rounded-[18px] min-[600px]:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="add-title"
              className="text-[18px] font-extrabold tracking-[-0.025em]"
            >
              Add a bookmark
            </h2>
            <p className="mt-0.5 text-[11.5px] font-medium text-muted-foreground">
              A link worth keeping.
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <FieldLabel htmlFor="add-url">Link</FieldLabel>
            <input
              ref={urlRef}
              id="add-url"
              type="text"
              inputMode="url"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value)
                if (error) setError(null)
              }}
              placeholder="https://…"
              className={INPUT_CLASS}
              disabled={saved}
            />
          </div>

          <div>
            <FieldLabel htmlFor="add-name">Title</FieldLabel>
            <input
              id="add-name"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Leave blank to use the domain"
              className={INPUT_CLASS}
              disabled={saved}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel htmlFor="add-category">Category</FieldLabel>
              <select
                id="add-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as Category)
                }
                className={cn(INPUT_CLASS, "appearance-none")}
                disabled={saved}
              >
                {categories.map((meta) => (
                  <option key={meta.name} value={meta.name}>
                    {meta.emoji} {meta.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="add-tags">Tags</FieldLabel>
              <input
                id="add-tags"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="design, reading"
                className={INPUT_CLASS}
                disabled={saved}
              />
            </div>
          </div>

          {error ? (
            <p className="rounded-lg bg-destructive/8 px-2.5 py-2 text-[11px] font-semibold text-destructive">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[10px] px-3 text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || saved}
              className={cn(
                "flex h-9 min-w-[118px] items-center justify-center gap-1.5 rounded-[10px] px-3.5 text-[12px] font-bold text-white shadow-[0_5px_14px_rgba(59,108,246,0.24)] transition active:translate-y-px",
                saved
                  ? "bg-success"
                  : "bg-primary hover:brightness-105 disabled:opacity-70",
              )}
            >
              {saved ? (
                <>
                  <Check size={14} weight="bold" />
                  Saved
                </>
              ) : (
                <>
                  <Plus size={14} weight="bold" />
                  {saving ? "Saving…" : "Save bookmark"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
