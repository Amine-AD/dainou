import { useState } from "react"

import {
  ArrowSquareOut,
  CaretLeft,
  PencilSimple,
  Trash,
} from "@phosphor-icons/react"

import type { BookmarkPatch } from "@/hooks/use-bookmarks"
import { categoryMeta } from "@/lib/bookmarks/categories"
import { formatFullDate } from "@/lib/bookmarks/format"
import type { Bookmark, CategoryMeta } from "@/lib/bookmarks/types"
import { getDomain, getInitial } from "@/lib/bookmarks/url"
import { cn } from "@/lib/utils"

interface DetailPaneProps {
  bookmark: Bookmark | null
  loading: boolean
  categories: CategoryMeta[]
  onBack: () => void
  onSave: (patch: BookmarkPatch) => Promise<boolean>
  onDelete: () => void
}

const GHOST_BUTTON =
  "flex h-8 items-center gap-1.5 rounded-[9px] bg-secondary px-2.5 text-[11.5px] font-semibold text-[#4A4A52] transition-colors hover:bg-[#EBEBEF] hover:text-foreground"

function FieldLabel({ children, htmlFor }: { children: React.ReactNode; htmlFor: string }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1 block text-[10px] font-extrabold tracking-[0.09em] text-[#7A7A84] uppercase"
    >
      {children}
    </label>
  )
}

const INPUT_CLASS =
  "w-full rounded-[9px] border border-border bg-white px-2.5 py-2 text-[12.5px] font-medium text-foreground outline-none transition focus:border-primary focus:ring-[3px] focus:ring-primary/15"

function EditForm({
  bookmark,
  categories,
  onSave,
}: {
  bookmark: Bookmark
  categories: CategoryMeta[]
  onSave: (patch: BookmarkPatch) => Promise<boolean>
}) {
  const [title, setTitle] = useState(bookmark.title)
  const [description, setDescription] = useState(bookmark.description)
  const [category, setCategory] = useState(bookmark.category)
  const [tags, setTags] = useState(bookmark.tags.join(", "))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) {
      setError("Give the bookmark a title.")
      return
    }

    setSaving(true)
    setError(null)
    const ok = await onSave({
      title: title.trim(),
      description: description.trim(),
      category,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    })

    if (!ok) {
      setSaving(false)
      setError("Couldn’t save changes. Try again.")
    }
  }

  return (
    <form id="edit-form" onSubmit={handleSubmit} className="space-y-3.5">
      <div>
        <FieldLabel htmlFor="edit-title">Title</FieldLabel>
        <input
          id="edit-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={INPUT_CLASS}
          autoFocus
        />
      </div>

      <div>
        <FieldLabel htmlFor="edit-description">Description</FieldLabel>
        <textarea
          id="edit-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={4}
          placeholder="What made this worth keeping?"
          className={cn(INPUT_CLASS, "resize-y leading-relaxed")}
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <FieldLabel htmlFor="edit-category">Category</FieldLabel>
          <select
            id="edit-category"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as Bookmark["category"])
            }
            className={cn(INPUT_CLASS, "appearance-none")}
          >
            {categories.map((meta) => (
              <option key={meta.name} value={meta.name}>
                {meta.emoji} {meta.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor="edit-tags">Tags</FieldLabel>
          <input
            id="edit-tags"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="design, reading"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {error ? (
        <p className="rounded-lg bg-destructive/8 px-2.5 py-1.5 text-[11px] font-semibold text-destructive">
          {error}
        </p>
      ) : null}

      <p className="text-[10.5px] text-muted-foreground">
        {saving
          ? "Saving changes…"
          : "Changes are saved when you press save."}
      </p>
    </form>
  )
}

export function DetailPane({
  bookmark,
  loading,
  categories,
  onBack,
  onSave,
  onDelete,
}: DetailPaneProps) {
  const [editing, setEditing] = useState(false)

  async function handleSave(patch: BookmarkPatch): Promise<boolean> {
    const ok = await onSave(patch)
    if (ok) setEditing(false)
    return ok
  }

  if (!bookmark) {
    return (
      <section
        aria-label="Bookmark details"
        className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(17,17,19,0.04)]"
      >
        {loading ? (
          <div className="space-y-4 p-6">
            <div className="aspect-[16/8.5] animate-pulse rounded-[14px] bg-secondary" />
            <div className="h-6 w-3/4 animate-pulse rounded bg-secondary" />
            <div className="h-3 w-1/3 animate-pulse rounded bg-secondary" />
            <div className="h-20 animate-pulse rounded-xl bg-secondary" />
          </div>
        ) : (
          <div className="animate-fade-up grid flex-1 place-items-center px-6 text-center">
            <div>
              <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-accent text-3xl">
                🔖
              </div>
              <p className="mt-4 text-[15px] font-bold">Nothing selected</p>
              <p className="mx-auto mt-1 max-w-[230px] text-[12px] leading-relaxed text-muted-foreground">
                Pick a bookmark from the list, or add a new link to your shelf.
              </p>
            </div>
          </div>
        )}
      </section>
    )
  }

  const meta = categoryMeta(bookmark.category)

  return (
    <section
      aria-label="Bookmark details"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(17,17,19,0.04)]"
    >
      <div className="pane-scroll min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-4 min-[901px]:px-7 min-[901px]:pt-6">
        <div className="mb-3 flex items-center justify-between min-[901px]:hidden">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-0.5 text-[12px] font-bold text-muted-foreground transition-colors hover:text-foreground"
          >
            <CaretLeft size={15} weight="bold" />
            Back
          </button>
          <span className="text-[9.5px] font-extrabold tracking-[0.1em] text-[#9A9AA3] uppercase">
            {meta.name}
          </span>
        </div>

        {editing ? (
          <EditForm
            key={bookmark.id}
            bookmark={bookmark}
            categories={categories}
            onSave={handleSave}
          />
        ) : (
          <div className="animate-fade-up">
            <div
              className="mb-5 grid aspect-[16/8.5] place-items-center overflow-hidden rounded-[14px]"
              style={{
                background: bookmark.image
                  ? undefined
                  : "linear-gradient(135deg,#f3f5fb,#e9eef9 60%,#e2e9f7)",
              }}
            >
              {bookmark.image ? (
                <img
                  src={bookmark.image}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="text-[92px] leading-none font-extrabold tracking-[-0.06em] text-[#C0CEEB] select-none"
                >
                  {getInitial(bookmark.title)}
                </span>
              )}
            </div>

            <h1 className="text-[24px] leading-[1.15] font-extrabold tracking-[-0.035em] text-balance">
              {bookmark.title}
            </h1>

            <a
              href={bookmark.url}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] font-semibold text-primary transition-colors hover:text-[#2C56CF] hover:underline"
            >
              {getDomain(bookmark.url)}
              <ArrowSquareOut size={11} weight="bold" />
            </a>

            <p
              className={cn(
                "mt-3.5 text-[13px] leading-[1.8]",
                bookmark.description
                  ? "text-[#4A4A52]"
                  : "text-muted-foreground italic",
              )}
            >
              {bookmark.description || "No description yet."}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-1 text-[10px] font-bold text-primary">
                <span aria-hidden="true">{meta.emoji}</span>
                {meta.name}
              </span>
              {bookmark.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-secondary px-2 py-1 text-[10px] font-bold text-[#6E6E76]"
                >
                  #{tag}
                </span>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-[#EFEFF2] bg-[#FAFAFB] px-4 py-3 min-[1280px]:grid-cols-3">
              <div>
                <p className="text-[9px] font-extrabold tracking-[0.09em] text-[#9A9AA3] uppercase">
                  Added
                </p>
                <p className="mt-0.5 text-[11.5px] font-semibold text-[#3F3F46]">
                  {formatFullDate(bookmark.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-[9px] font-extrabold tracking-[0.09em] text-[#9A9AA3] uppercase">
                  Updated
                </p>
                <p className="mt-0.5 text-[11.5px] font-semibold text-[#3F3F46]">
                  {formatFullDate(bookmark.updatedAt)}
                </p>
              </div>
              <div>
                <p className="text-[9px] font-extrabold tracking-[0.09em] text-[#9A9AA3] uppercase">
                  Category
                </p>
                <p className="mt-0.5 text-[11.5px] font-semibold text-[#3F3F46]">
                  {meta.emoji} {meta.name}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-border px-5 py-3 min-[901px]:px-7">
        {editing ? (
          <>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className={GHOST_BUTTON}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-form"
              className="ml-auto flex h-9 items-center gap-1.5 rounded-[10px] bg-primary px-3.5 text-[12px] font-bold text-white shadow-[0_5px_14px_rgba(59,108,246,0.22)] transition hover:brightness-105 active:translate-y-px"
            >
              Save changes
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={GHOST_BUTTON}
            >
              <PencilSimple size={13} />
              Edit
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 text-[11.5px] font-semibold text-[#B14A4A] transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash size={13} />
              Delete
            </button>
            <a
              href={bookmark.url}
              target="_blank"
              rel="noreferrer"
              className="ml-auto flex h-9 items-center gap-1.5 rounded-[10px] bg-primary px-3.5 text-[12px] font-bold text-white shadow-[0_5px_14px_rgba(59,108,246,0.22)] transition hover:brightness-105 active:translate-y-px"
            >
              Open link
              <ArrowSquareOut size={13} weight="bold" />
            </a>
          </>
        )}
      </div>
    </section>
  )
}
