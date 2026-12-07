const GIS_SRC = "https://accounts.google.com/gsi/client"
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.appdata"
const TOKEN_SAFETY_WINDOW_MS = 60_000

const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim()

interface TokenResponse {
  access_token?: string
  expires_in?: number | string
  error?: string
  error_description?: string
}

interface TokenError {
  type?: string
  message?: string
}

interface TokenClient {
  requestAccessToken: () => void
}

interface TokenClientConfig {
  client_id: string
  scope: string
  callback: (response: TokenResponse) => void
  error_callback?: (error: TokenError) => void
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: TokenClientConfig) => TokenClient
        }
      }
    }
  }
}

export class GoogleAuthError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = "GoogleAuthError"
    this.code = code
  }
}

interface AccessToken {
  accessToken: string
  expiresAt: number
}

let currentToken: AccessToken | null = null

export function isGoogleConfigured(): boolean {
  return clientId.length > 0
}

export function getAccessToken(): string | null {
  if (!currentToken) return null
  if (Date.now() >= currentToken.expiresAt) {
    currentToken = null
    return null
  }
  return currentToken.accessToken
}

export function clearAccessToken(): void {
  currentToken = null
}

function waitForGis(timeoutMs = 10_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now()

    const check = () => {
      if (window.google?.accounts?.oauth2) {
        resolve()
        return
      }
      if (Date.now() - startedAt > timeoutMs) {
        reject(
          new GoogleAuthError(
            "unavailable",
            "Google sign-in did not load. Check your connection and try again.",
          ),
        )
        return
      }
      window.setTimeout(check, 100)
    }

    check()
  })
}

function ensureGisScript(): void {
  if (document.querySelector(`script[src="${GIS_SRC}"]`)) return

  const script = document.createElement("script")
  script.src = GIS_SRC
  script.async = true
  script.defer = true
  document.head.append(script)
}

async function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return
  ensureGisScript()
  await waitForGis()
}

export async function requestAccessToken(): Promise<string> {
  if (!clientId) {
    throw new GoogleAuthError(
      "missing_client_id",
      "Add VITE_GOOGLE_CLIENT_ID to enable Google sign-in.",
    )
  }

  await loadGis()
  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new GoogleAuthError("unavailable", "Google sign-in is unavailable.")
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new GoogleAuthError(
              response.error ?? "unknown",
              response.error_description ?? "Google sign-in failed.",
            ),
          )
          return
        }

        const rawSeconds = Number(response.expires_in ?? 3600)
        const seconds = Number.isFinite(rawSeconds) ? rawSeconds : 3600
        const ttlMs = Math.max(seconds * 1000 - TOKEN_SAFETY_WINDOW_MS, 30_000)

        currentToken = {
          accessToken: response.access_token,
          expiresAt: Date.now() + ttlMs,
        }
        resolve(response.access_token)
      },
      error_callback: (error) => {
        reject(
          new GoogleAuthError(
            error.type ?? "unknown",
            error.message ?? "Google sign-in was cancelled.",
          ),
        )
      },
    })

    client.requestAccessToken()
  })
}
