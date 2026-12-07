import { parseBookmarksFile } from "@/lib/bookmarks/parse"
import type { BookmarksFile } from "@/lib/bookmarks/types"

import { AuthExpiredError, StorageError, type StorageAdapter } from "./types"

const DRIVE_FILES = "https://www.googleapis.com/drive/v3/files"
const DRIVE_UPLOAD = "https://www.googleapis.com/upload/drive/v3/files"
const FILE_NAME = "bookmarks.json"
const APP_DATA_FOLDER = "appDataFolder"

interface DriveFile {
  id: string
  name?: string
  modifiedTime?: string
}

export interface DriveAdapterOptions {
  getAccessToken: () => string | null
}

export function createDriveAdapter({
  getAccessToken,
}: DriveAdapterOptions): StorageAdapter {
  let fileId: string | null = null

  async function authorizedFetch(
    url: string,
    init?: RequestInit,
  ): Promise<Response> {
    const token = getAccessToken()
    if (!token) throw new AuthExpiredError()

    const headers = new Headers(init?.headers)
    headers.set("authorization", `Bearer ${token}`)

    const response = await fetch(url, { ...init, headers })
    if (response.status === 401) throw new AuthExpiredError()
    if (!response.ok) {
      throw new StorageError(`Drive request failed (${response.status}).`)
    }
    return response
  }

  async function findFile(): Promise<DriveFile | null> {
    if (fileId) return { id: fileId }

    const query = encodeURIComponent(`name='${FILE_NAME}' and trashed=false`)
    const fields = encodeURIComponent("files(id,name,modifiedTime)")
    const response = await authorizedFetch(
      `${DRIVE_FILES}?spaces=${APP_DATA_FOLDER}&q=${query}&fields=${fields}`,
    )
    const data = (await response.json()) as { files?: DriveFile[] }
    const file = data.files?.[0] ?? null
    fileId = file?.id ?? null
    return file
  }

  async function createFile(): Promise<string> {
    const response = await authorizedFetch(DRIVE_FILES, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: FILE_NAME, parents: [APP_DATA_FOLDER] }),
    })
    const data = (await response.json()) as { id?: string }
    if (!data.id) throw new StorageError("Drive did not return a file id.")
    fileId = data.id
    return data.id
  }

  return {
    kind: "drive",
    async load() {
      const file = await findFile()
      if (!file) return { version: 1, bookmarks: [] }

      const response = await authorizedFetch(
        `${DRIVE_FILES}/${file.id}?alt=media`,
      )
      const raw: unknown = await response.json()
      return parseBookmarksFile(raw)
    },
    async save(file: BookmarksFile) {
      const id = fileId ?? (await findFile())?.id ?? (await createFile())

      await authorizedFetch(`${DRIVE_UPLOAD}/${id}?uploadType=media`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(file),
      })
    },
  }
}
