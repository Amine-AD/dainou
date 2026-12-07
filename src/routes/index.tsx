import { createFileRoute } from "@tanstack/react-router"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  clearAccessToken,
  getAccessToken,
  isGoogleConfigured,
  requestAccessToken,
} from "@/lib/auth/google"
import { visibleBookmarks } from "@/lib/bookmarks/merge"
import { createSeedBookmarks } from "@/lib/bookmarks/seed"
import type { Bookmark, BookmarksFile } from "@/lib/bookmarks/types"
import { getDomain } from "@/lib/bookmarks/url"
import {
  createDriveAdapter,
  createLocalStorageAdapter,
  type StorageAdapter,
} from "@/lib/storage"

export const Route = createFileRoute("/")({ component: App })

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong."
}

function App() {
  const [file, setFile] = useState<BookmarksFile | null>(null)
  const [notice, setNotice] = useState("Loading demo storage…")
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [driveAdapter, setDriveAdapter] = useState<StorageAdapter | null>(null)
  const [driveStatus, setDriveStatus] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const adapter = createLocalStorageAdapter()

    void adapter
      .load()
      .then((loaded) => {
        if (!active) return
        setFile(loaded)
        setNotice(
          `Demo storage ready — ${visibleBookmarks(loaded.bookmarks).length} bookmarks.`,
        )
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoadError(messageOf(error))
      })

    return () => {
      active = false
    }
  }, [])

  const visible = file ? visibleBookmarks(file.bookmarks) : []

  async function addSample() {
    if (!file) return
    const now = new Date().toISOString()
    const bookmark: Bookmark = {
      id: crypto.randomUUID(),
      url: "https://www.are.na",
      title: "A new demo bookmark",
      description:
        "Added from the storage check. Reload the page and it should still be here.",
      image: null,
      tags: ["demo"],
      category: "Design",
      createdAt: now,
      updatedAt: now,
      deleted: false,
    }
    const next: BookmarksFile = {
      ...file,
      bookmarks: [bookmark, ...file.bookmarks],
    }

    setBusy(true)
    setLoadError(null)
    try {
      await createLocalStorageAdapter().save(next)
      setFile(next)
      setNotice("Saved to demo storage. Reload to confirm persistence.")
    } catch (error) {
      setLoadError(messageOf(error))
    } finally {
      setBusy(false)
    }
  }

  async function resetDemo() {
    const next: BookmarksFile = {
      version: 1,
      bookmarks: createSeedBookmarks(),
    }

    setBusy(true)
    setLoadError(null)
    try {
      await createLocalStorageAdapter().save(next)
      setFile(next)
      setNotice("Demo data reset to the nine seed bookmarks.")
    } catch (error) {
      setLoadError(messageOf(error))
    } finally {
      setBusy(false)
    }
  }

  async function connectDrive() {
    setBusy(true)
    setDriveStatus("Connecting to Google…")
    try {
      await requestAccessToken()
      const adapter = createDriveAdapter({ getAccessToken })
      const remote = await adapter.load()
      setDriveAdapter(adapter)
      setDriveStatus(
        `Connected. ${visibleBookmarks(remote.bookmarks).length} bookmarks in Drive.`,
      )
    } catch (error) {
      clearAccessToken()
      setDriveAdapter(null)
      setDriveStatus(messageOf(error))
    } finally {
      setBusy(false)
    }
  }

  async function pushToDrive() {
    if (!file || !driveAdapter) return

    setBusy(true)
    setDriveStatus("Uploading demo data…")
    try {
      await driveAdapter.save(file)
      setDriveStatus(
        `Uploaded ${visibleBookmarks(file.bookmarks).length} bookmarks to Drive.`,
      )
    } catch (error) {
      clearAccessToken()
      setDriveAdapter(null)
      setDriveStatus(messageOf(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-svh place-items-center p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <header className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[#3B6CF6] to-[#6C8CFF] text-lg font-extrabold text-white shadow-md shadow-primary/25">
            K
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight">Dainou</h1>
            <p className="text-xs text-muted-foreground">
              Phase 1 storage check — this screen is temporary.
            </p>
          </div>
        </header>

        <section className="mt-6 rounded-xl border border-border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">Demo storage</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{notice}</p>
            </div>
            <span className="rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-bold text-success">
              localStorage
            </span>
          </div>

          <ul className="mt-3 space-y-1.5">
            {visible.slice(0, 4).map((bookmark) => (
              <li
                key={bookmark.id}
                className="flex items-baseline justify-between gap-3 text-xs"
              >
                <span className="truncate font-semibold">{bookmark.title}</span>
                <span className="shrink-0 text-muted-foreground">
                  {getDomain(bookmark.url)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={addSample} disabled={busy || !file}>
              Add demo bookmark
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={resetDemo}
              disabled={busy}
            >
              Reset seed data
            </Button>
          </div>
        </section>

        <section className="mt-4 rounded-xl border border-border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">Google Drive</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {isGoogleConfigured()
                  ? "Client ID detected. Connect to test appDataFolder sync."
                  : "Not configured. Add VITE_GOOGLE_CLIENT_ID to test live sync."}
              </p>
            </div>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-muted-foreground">
              appDataFolder
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={connectDrive}
              disabled={busy || !isGoogleConfigured()}
            >
              Connect Google
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={pushToDrive}
              disabled={busy || !driveAdapter || !file}
            >
              Upload demo data
            </Button>
          </div>

          {driveStatus ? (
            <p className="mt-3 text-xs text-muted-foreground">{driveStatus}</p>
          ) : null}
        </section>

        {loadError ? (
          <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
            {loadError}
          </p>
        ) : null}
      </div>
    </main>
  )
}
