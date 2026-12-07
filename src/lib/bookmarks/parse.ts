import {
  CATEGORY_NAMES,
  type Bookmark,
  type BookmarksFile,
  type Category,
} from "./types"

const CATEGORY_SET = new Set<string>(CATEGORY_NAMES)

export class BookmarksFileError extends Error {
  constructor(message = "The bookmarks file is not in the expected format.") {
    super(message)
    this.name = "BookmarksFileError"
  }
}

function toBookmark(value: unknown): Bookmark | null {
  if (typeof value !== "object" || value === null) return null

  const raw = value as Record<string, unknown>
  const url = typeof raw.url === "string" ? raw.url : ""
  const title = typeof raw.title === "string" ? raw.title : ""
  if (!url || !title) return null

  const category: Category =
    typeof raw.category === "string" && CATEGORY_SET.has(raw.category)
      ? (raw.category as Category)
      : "Reading"

  const createdAt =
    typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString()

  return {
    id:
      typeof raw.id === "string" && raw.id.length > 0
        ? raw.id
        : crypto.randomUUID(),
    url,
    title,
    description: typeof raw.description === "string" ? raw.description : "",
    image: typeof raw.image === "string" ? raw.image : null,
    tags: Array.isArray(raw.tags)
      ? raw.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    category,
    createdAt,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : createdAt,
    deleted: raw.deleted === true,
  }
}

export function parseBookmarksFile(value: unknown): BookmarksFile {
  if (typeof value !== "object" || value === null) {
    throw new BookmarksFileError()
  }

  const raw = value as { bookmarks?: unknown }
  if (!Array.isArray(raw.bookmarks)) {
    throw new BookmarksFileError()
  }

  const bookmarks = raw.bookmarks
    .map(toBookmark)
    .filter((bookmark): bookmark is Bookmark => bookmark !== null)

  return { version: 1, bookmarks }
}
