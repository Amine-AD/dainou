import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import {
  clearAccessToken,
  getAccessToken,
  requestAccessToken,
} from "@/lib/auth/google"
import { mergeBookmarks, visibleBookmarks } from "@/lib/bookmarks/merge"
import type {
  Bookmark,
  BookmarksFile,
  Category,
} from "@/lib/bookmarks/types"
import { getDomain, normalizeUrl } from "@/lib/bookmarks/url"
import {
  AuthExpiredError,
  createDriveAdapter,
  createLocalStorageAdapter,
  type StorageAdapter,
} from "@/lib/storage"

export type StorageKind = "demo" | "drive"
export type SyncState = "idle" | "saving" | "saved" | "error"
export type LoadState = "loading" | "ready" | "error"

export interface NewBookmarkInput {
  url: string
  title: string
  category: Category
  tags: string[]
}

export type BookmarkPatch = Partial<
  Pick<Bookmark, "title" | "description" | "category" | "tags">
>

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong."
}

function cleanTags(tags: string[]): string[] {
  return [...new Set(tags.map((tag) => tag.trim().toLowerCase()))].filter(
    Boolean,
  )
}

export function useBookmarks() {
  const [file, setFile] = useState<BookmarksFile | null>(null)
  const [loadState, setLoadState] = useState<LoadState>("loading")
  const [loadError, setLoadError] = useState<string | null>(null)
  const [sync, setSync] = useState<SyncState>("idle")
  const [syncError, setSyncError] = useState<string | null>(null)
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null)
  const [storageKind, setStorageKind] = useState<StorageKind>("demo")
  const [connecting, setConnecting] = useState(false)

  const adapterRef = useRef<StorageAdapter>(createLocalStorageAdapter())
  const localAdapterRef = useRef<StorageAdapter>(createLocalStorageAdapter())
  const fileRef = useRef<BookmarksFile | null>(null)
  const saveChainRef = useRef<Promise<void>>(Promise.resolve())
  const saveSeqRef = useRef(0)

  const applyFile = useCallback((next: BookmarksFile) => {
    fileRef.current = next
    setFile(next)
  }, [])

  const commit = useCallback(
    async (next: BookmarksFile): Promise<boolean> => {
      applyFile(next)
      setSync("saving")
      setSyncError(null)

      const seq = ++saveSeqRef.current
      const adapter = adapterRef.current
      const run = saveChainRef.current.then(async () => {
        if (adapter.kind !== "demo") {
          try {
            await localAdapterRef.current.save(next)
          } catch {
            // Best-effort local mirror; the Drive save below is authoritative.
          }
        }
        return adapter.save(next)
      })
      saveChainRef.current = run.catch(() => undefined)

      try {
        await run
        if (saveSeqRef.current === seq) {
          setSync("saved")
          setLastSyncedAt(Date.now())
        }
        return true
      } catch (error) {
        if (saveSeqRef.current === seq) {
          setSync("error")
          setSyncError(errorMessage(error))
          if (error instanceof AuthExpiredError) clearAccessToken()
        }
        return false
      }
    },
    [applyFile],
  )

  useEffect(() => {
    let active = true

    void adapterRef.current
      .load()
      .then((loaded) => {
        if (!active) return
        applyFile(loaded)
        setLoadState("ready")
        setSync("saved")
        setLastSyncedAt(Date.now())
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoadError(errorMessage(error))
        setLoadState("error")
      })

    return () => {
      active = false
    }
  }, [applyFile])

  const reload = useCallback(async () => {
    setLoadState("loading")
    setLoadError(null)
    try {
      const loaded = await adapterRef.current.load()
      applyFile(loaded)
      setLoadState("ready")
      setSync("saved")
      setLastSyncedAt(Date.now())
    } catch (error) {
      setLoadError(errorMessage(error))
      setLoadState("error")
    }
  }, [applyFile])

  const addBookmark = useCallback(
    async (input: NewBookmarkInput): Promise<Bookmark | null> => {
      const current = fileRef.current
      const url = normalizeUrl(input.url)
      if (!current || !url) return null

      const now = new Date().toISOString()
      const bookmark: Bookmark = {
        id: crypto.randomUUID(),
        url,
        title: input.title.trim() || getDomain(url),
        description: "",
        image: null,
        tags: cleanTags(input.tags),
        category: input.category,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }

      await commit({
        ...current,
        bookmarks: [bookmark, ...current.bookmarks],
      })
      return bookmark
    },
    [commit],
  )

  const updateBookmark = useCallback(
    async (id: string, patch: BookmarkPatch): Promise<boolean> => {
      const current = fileRef.current
      if (!current) return false

      const now = new Date().toISOString()
      const bookmarks = current.bookmarks.map((bookmark) =>
        bookmark.id === id
          ? {
              ...bookmark,
              ...patch,
              tags: patch.tags ? cleanTags(patch.tags) : bookmark.tags,
              updatedAt: now,
            }
          : bookmark,
      )

      return commit({ ...current, bookmarks })
    },
    [commit],
  )

  const deleteBookmark = useCallback(
    async (id: string): Promise<Bookmark | null> => {
      const current = fileRef.current
      if (!current) return null

      const target = current.bookmarks.find((bookmark) => bookmark.id === id)
      if (!target) return null

      const now = new Date().toISOString()
      const bookmarks = current.bookmarks.map((bookmark) =>
        bookmark.id === id
          ? { ...bookmark, deleted: true, updatedAt: now }
          : bookmark,
      )

      await commit({ ...current, bookmarks })
      return target
    },
    [commit],
  )

  const restoreBookmark = useCallback(
    async (bookmark: Bookmark): Promise<boolean> => {
      const current = fileRef.current
      if (!current) return false

      const now = new Date().toISOString()
      const exists = current.bookmarks.some((item) => item.id === bookmark.id)
      const bookmarks = exists
        ? current.bookmarks.map((item) =>
            item.id === bookmark.id
              ? { ...item, deleted: false, updatedAt: now }
              : item,
          )
        : [{ ...bookmark, deleted: false, updatedAt: now }, ...current.bookmarks]

      return commit({ ...current, bookmarks })
    },
    [commit],
  )

  const importBookmarks = useCallback(
    async (imported: BookmarksFile): Promise<boolean> => {
      const current = fileRef.current
      return commit({
        version: 1,
        bookmarks: mergeBookmarks(current?.bookmarks ?? [], imported.bookmarks),
      })
    },
    [commit],
  )

  const retrySync = useCallback(async () => {
    const current = fileRef.current
    if (!current) return
    await commit(current)
  }, [commit])

  const connectDrive = useCallback(async () => {
    setConnecting(true)
    try {
      await requestAccessToken()
      const drive = createDriveAdapter({ getAccessToken })
      const remote = await drive.load()
      const merged: BookmarksFile = {
        version: 1,
        bookmarks: mergeBookmarks(fileRef.current?.bookmarks ?? [], remote.bookmarks),
      }

      await drive.save(merged)
      adapterRef.current = drive
      applyFile(merged)
      setStorageKind("drive")
      setSync("saved")
      setSyncError(null)
      setLastSyncedAt(Date.now())
    } catch (error) {
      clearAccessToken()
      throw error
    } finally {
      setConnecting(false)
    }
  }, [applyFile])

  const disconnectDrive = useCallback(async () => {
    const local = createLocalStorageAdapter()
    const current = fileRef.current
    if (current) await local.save(current)

    adapterRef.current = local
    setStorageKind("demo")
    clearAccessToken()
    if (current) {
      setSync("saved")
      setSyncError(null)
      setLastSyncedAt(Date.now())
    }
  }, [])

  const bookmarks = useMemo(
    () => (file ? visibleBookmarks(file.bookmarks) : []),
    [file],
  )
  const allBookmarks = useMemo(() => file?.bookmarks ?? [], [file])

  return {
    bookmarks,
    allBookmarks,
    loadState,
    loadError,
    sync,
    syncError,
    lastSyncedAt,
    storageKind,
    connecting,
    addBookmark,
    updateBookmark,
    deleteBookmark,
    restoreBookmark,
    importBookmarks,
    retrySync,
    reload,
    connectDrive,
    disconnectDrive,
  }
}
