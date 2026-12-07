import { parseBookmarksFile } from "@/lib/bookmarks/parse"
import { createSeedBookmarks } from "@/lib/bookmarks/seed"
import type { BookmarksFile } from "@/lib/bookmarks/types"

import type { StorageAdapter } from "./types"

export const DEMO_STORAGE_KEY = "dainou.bookmarks.v1"

function read(): BookmarksFile | null {
  const raw = localStorage.getItem(DEMO_STORAGE_KEY)
  if (!raw) return null

  try {
    return parseBookmarksFile(JSON.parse(raw))
  } catch {
    return null
  }
}

function write(file: BookmarksFile): void {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(file))
}

export function createLocalStorageAdapter(): StorageAdapter {
  return {
    kind: "demo",
    async load() {
      const existing = read()
      if (existing) return existing

      const seeded: BookmarksFile = {
        version: 1,
        bookmarks: createSeedBookmarks(),
      }
      write(seeded)
      return seeded
    },
    async save(file) {
      write(file)
    },
  }
}
