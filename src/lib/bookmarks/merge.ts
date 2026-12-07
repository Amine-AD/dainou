import type { Bookmark } from "./types"

function timeOf(value: string): number {
  const time = Date.parse(value)
  return Number.isNaN(time) ? 0 : time
}

export function isNewer(candidate: Bookmark, current: Bookmark): boolean {
  return timeOf(candidate.updatedAt) > timeOf(current.updatedAt)
}

export function mergeBookmarks(
  local: Bookmark[],
  remote: Bookmark[],
): Bookmark[] {
  const byId = new Map<string, Bookmark>()

  for (const bookmark of remote) byId.set(bookmark.id, bookmark)

  for (const bookmark of local) {
    const current = byId.get(bookmark.id)
    if (!current || isNewer(bookmark, current)) {
      byId.set(bookmark.id, bookmark)
    }
  }

  return [...byId.values()]
}

export function sortNewestFirst(bookmarks: Bookmark[]): Bookmark[] {
  return [...bookmarks].sort(
    (a, b) => timeOf(b.createdAt) - timeOf(a.createdAt),
  )
}

export function visibleBookmarks(bookmarks: Bookmark[]): Bookmark[] {
  return sortNewestFirst(bookmarks.filter((bookmark) => !bookmark.deleted))
}
