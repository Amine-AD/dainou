const FULL_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
})

const SHORT_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
})

const SAVED_TIME = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
})

function toDate(value: string): Date | null {
  const time = Date.parse(value)
  return Number.isNaN(time) ? null : new Date(time)
}

export function formatFullDate(value: string): string {
  const date = toDate(value)
  return date ? FULL_DATE.format(date) : "—"
}

export function formatShortDate(value: string): string {
  const date = toDate(value)
  return date ? SHORT_DATE.format(date) : "—"
}

export function formatSavedAt(timestamp: number | null): string {
  return timestamp ? SAVED_TIME.format(timestamp) : "Not yet"
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`
}
