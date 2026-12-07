import type { BookmarksFile } from "@/lib/bookmarks/types"

export interface StorageAdapter {
  readonly kind: "demo" | "drive"
  load: () => Promise<BookmarksFile>
  save: (file: BookmarksFile) => Promise<void>
}

export class StorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = "StorageError"
  }
}

export class AuthExpiredError extends StorageError {
  constructor() {
    super("Google session expired. Reconnect to continue.")
    this.name = "AuthExpiredError"
  }
}
