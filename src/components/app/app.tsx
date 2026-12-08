import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { AddDialog } from "@/components/app/add-dialog"
import { BookmarkList } from "@/components/app/bookmark-list"
import { DetailPane } from "@/components/app/detail-pane"
import { SettingsDialog } from "@/components/app/settings-dialog"
import { Sidebar } from "@/components/app/sidebar"
import { Toast, type ToastData } from "@/components/app/toast"
import {
  useBookmarks,
  type BookmarkPatch,
  type NewBookmarkInput,
} from "@/hooks/use-bookmarks"
import { CATEGORIES } from "@/lib/bookmarks/categories"
import { plural } from "@/lib/bookmarks/format"
import { parseBookmarksFile } from "@/lib/bookmarks/parse"
import type { Bookmark, Category } from "@/lib/bookmarks/types"
import { cn } from "@/lib/utils"

function parseTime(iso: string): number {
  const time = Date.parse(iso)
  return Number.isNaN(time) ? 0 : time
}

export function App() {
  const {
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
  } = useBookmarks()

  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<Category | "all">("all")
  const [tag, setTag] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [online, setOnline] = useState(true)
  const [toast, setToast] = useState<ToastData | null>(null)

  const toastSeq = useRef(0)
  const searchRef = useRef<HTMLInputElement>(null)

  const configured = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)

  const showToast = useCallback(
    (message: string, action?: ToastData["action"]) => {
      toastSeq.current += 1
      setToast({ id: toastSeq.current, message, action })
    },
    [],
  )

  const dismissToast = useCallback(() => setToast(null), [])

  useEffect(() => {
    function handleOnline() {
      setOnline(true)
    }
    function handleOffline() {
      setOnline(false)
    }

    setOnline(navigator.onLine)
    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return bookmarks
      .filter((bookmark) => {
        if (category !== "all" && bookmark.category !== category) return false
        if (tag && !bookmark.tags.includes(tag)) return false
        if (!needle) return true
        const haystack = [
          bookmark.title,
          bookmark.description,
          bookmark.url,
          bookmark.category,
          bookmark.tags.join(" "),
        ]
          .join(" ")
          .toLowerCase()
        return haystack.includes(needle)
      })
      .sort((a, b) => parseTime(b.createdAt) - parseTime(a.createdAt))
  }, [bookmarks, category, tag, query])

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const bookmark of bookmarks) {
      counts.set(bookmark.category, (counts.get(bookmark.category) ?? 0) + 1)
    }
    return CATEGORIES.map((meta) => ({
      meta,
      count: counts.get(meta.name) ?? 0,
    }))
  }, [bookmarks])

  const tags = useMemo<Array<[string, number]>>(() => {
    const counts = new Map<string, number>()
    for (const bookmark of bookmarks) {
      for (const item of bookmark.tags) {
        counts.set(item, (counts.get(item) ?? 0) + 1)
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
  }, [bookmarks])

  useEffect(() => {
    if (loadState !== "ready") return
    if (visible.length === 0) {
      if (selectedId !== null) setSelectedId(null)
      setDetailOpen(false)
      return
    }
    if (!selectedId || !visible.some((bookmark) => bookmark.id === selectedId)) {
      setSelectedId(visible[0].id)
    }
  }, [visible, selectedId, loadState])

  const selected =
    visible.find((bookmark) => bookmark.id === selectedId) ?? null

  const syncTone: "ok" | "busy" | "error" =
    sync === "error"
      ? "error"
      : sync === "saving" || loadState === "loading"
        ? "busy"
        : "ok"

  const syncLabel =
    loadState === "loading"
      ? "Loading…"
      : sync === "saving"
        ? "Saving…"
        : sync === "error"
          ? "Save failed"
          : storageKind === "demo"
            ? "Saved on this device"
            : "Synced just now"

  function handleQueryChange(value: string) {
    setQuery(value)
    if (value.trim()) setTag(null)
  }

  function clearFilters() {
    setQuery("")
    setCategory("all")
    setTag(null)
  }

  function handleAll() {
    setCategory("all")
    setTag(null)
    setSidebarOpen(false)
  }

  function handleCategory(next: Category) {
    setCategory(next)
    setTag(null)
    setSidebarOpen(false)
  }

  function handleTag(next: string) {
    setTag(next)
    setCategory("all")
    setSidebarOpen(false)
  }

  function handleSelect(id: string) {
    setSelectedId(id)
    setDetailOpen(true)
  }

  async function handleAdd(
    input: NewBookmarkInput,
  ): Promise<Bookmark | null> {
    const created = await addBookmark(input)
    if (!created) return null

    clearFilters()
    setSelectedId(created.id)
    setDetailOpen(true)
    return created
  }

  async function handleSave(patch: BookmarkPatch): Promise<boolean> {
    if (!selected) return false
    return updateBookmark(selected.id, patch)
  }

  async function handleDelete() {
    if (!selected) return
    const target = selected
    const index = visible.findIndex((bookmark) => bookmark.id === target.id)
    const next: Bookmark | null =
      index >= 0 && index + 1 < visible.length
        ? visible[index + 1]
        : index > 0
          ? visible[index - 1]
          : null
    const removed = await deleteBookmark(target.id)

    if (!removed) {
      showToast("Couldn’t delete that bookmark.")
      return
    }

    setSelectedId(next?.id ?? null)
    if (!next) setDetailOpen(false)

    showToast("Bookmark deleted", {
      label: "Undo",
      onAction: async () => {
        await restoreBookmark(removed)
        setSelectedId(removed.id)
        setDetailOpen(true)
        showToast("Bookmark restored")
      },
    })
  }

  function handleExport() {
    const payload = JSON.stringify(
      { version: 1, bookmarks: allBookmarks },
      null,
      2,
    )
    const blob = new Blob([payload], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = "dainou-bookmarks.json"
    anchor.click()
    URL.revokeObjectURL(url)
    showToast("Bookmarks exported")
  }

  async function handleImport(text: string) {
    try {
      const parsed = parseBookmarksFile(JSON.parse(text) as unknown)
      const ok = await importBookmarks(parsed)
      if (!ok) {
        showToast("Couldn’t import that file. Try again.")
        return
      }
      showToast(`Imported ${plural(parsed.bookmarks.length, "bookmark")}`)
    } catch {
      showToast("That file isn’t a valid Dainou export.")
    }
  }

  async function handleConnect() {
    if (!configured) {
      setSettingsOpen(true)
      showToast("Add VITE_GOOGLE_CLIENT_ID to connect Google.")
      return
    }
    try {
      await connectDrive()
      showToast("Connected to Google Drive")
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Couldn’t connect Google.",
      )
    }
  }

  async function handleDisconnect() {
    await disconnectDrive()
    showToast("Disconnected from Google Drive")
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const typing =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)

      if (event.key === "Escape") {
        if (addOpen) setAddOpen(false)
        else if (settingsOpen) setSettingsOpen(false)
        else if (sidebarOpen) setSidebarOpen(false)
        else if (detailOpen) setDetailOpen(false)
        return
      }

      if (addOpen || settingsOpen) return

      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (typing) return

      if (event.key === "/") {
        event.preventDefault()
        searchRef.current?.focus()
        return
      }

      if (event.key.toLowerCase() === "n") {
        event.preventDefault()
        setAddOpen(true)
        return
      }

      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (visible.length === 0) return
        event.preventDefault()
        const currentIndex = visible.findIndex(
          (bookmark) => bookmark.id === selectedId,
        )
        const delta = event.key === "ArrowDown" ? 1 : -1
        const nextIndex = Math.min(
          Math.max(currentIndex + delta, 0),
          visible.length - 1,
        )
        setSelectedId(visible[nextIndex].id)
        setDetailOpen(true)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [visible, selectedId, addOpen, settingsOpen, sidebarOpen, detailOpen])

  return (
    <div className="min-h-dvh bg-background">
      <main
        inert={addOpen || settingsOpen}
        className="mx-auto grid h-dvh grid-cols-1 gap-2.5 p-2.5 min-[901px]:grid-cols-[236px_minmax(320px,378px)_minmax(0,1fr)]"
      >
        <Sidebar
          total={bookmarks.length}
          categories={categoryCounts}
          tags={tags}
          activeCategory={category}
          activeTag={tag}
          syncLabel={syncLabel}
          syncTone={syncTone}
          storageKind={storageKind}
          connecting={connecting}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onAll={handleAll}
          onCategory={handleCategory}
          onTag={handleTag}
          onRetry={() => {
            void retrySync()
          }}
          onSettings={() => {
            setSidebarOpen(false)
            setSettingsOpen(true)
          }}
          onConnect={() => {
            void handleConnect()
          }}
        />

        <div
          className={cn(
            "h-full min-h-0 min-w-0",
            detailOpen ? "max-[900px]:hidden" : "",
          )}
        >
          <BookmarkList
            bookmarks={visible}
            total={bookmarks.length}
            selectedId={selectedId}
            loading={loadState === "loading"}
            loadError={loadError}
            query={query}
            category={category}
            online={online}
            syncError={syncError}
            searchRef={searchRef}
            onRetryLoad={() => {
              void reload()
            }}
            onRetrySync={() => {
              void retrySync()
            }}
            onQueryChange={handleQueryChange}
            onClearFilters={clearFilters}
            onSelect={handleSelect}
            onAdd={() => setAddOpen(true)}
            onOpenSidebar={() => {
              setDetailOpen(false)
              setSidebarOpen(true)
            }}
          />
        </div>

        <div
          className={cn(
            "h-full min-h-0 min-w-0",
            detailOpen
              ? "max-[900px]:fixed max-[900px]:inset-[10px] max-[900px]:z-30"
              : "max-[900px]:hidden",
          )}
        >
          <DetailPane
            key={selected?.id ?? "empty"}
            bookmark={selected}
            loading={loadState === "loading"}
            categories={CATEGORIES}
            onBack={() => setDetailOpen(false)}
            onSave={handleSave}
            onDelete={() => {
              void handleDelete()
            }}
          />
        </div>
      </main>

      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 cursor-default bg-[rgba(17,17,19,0.3)] backdrop-blur-[1px] min-[901px]:hidden"
        />
      ) : null}

      {addOpen ? (
        <AddDialog
          categories={CATEGORIES}
          onClose={() => setAddOpen(false)}
          onSave={handleAdd}
        />
      ) : null}

      {settingsOpen ? (
        <SettingsDialog
          storageKind={storageKind}
          syncLabel={syncLabel}
          syncTone={syncTone}
          lastSyncedAt={lastSyncedAt}
          configured={configured}
          connecting={connecting}
          onClose={() => setSettingsOpen(false)}
          onConnect={() => {
            void handleConnect()
          }}
          onDisconnect={() => {
            void handleDisconnect()
          }}
          onExport={handleExport}
          onImport={handleImport}
        />
      ) : null}

      <Toast data={toast} onDismiss={dismissToast} />
    </div>
  )
}
