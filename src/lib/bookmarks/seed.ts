import type { Bookmark } from "./types"

const SEED: Omit<Bookmark, "createdAt" | "updatedAt" | "deleted">[] = [
  {
    id: "b1",
    title: "Principles of Product Design",
    url: "https://linear.app/method",
    description:
      "A field guide to the small decisions that make software feel considered. Notes on hierarchy, restraint, and why the best interfaces disappear.",
    image: null,
    tags: ["product", "craft"],
    category: "Design",
  },
  {
    id: "b2",
    title: "Building a Second Brain",
    url: "https://fortelabs.com",
    description:
      "A practical method for capturing, organizing, and retrieving the ideas that matter. The chapter on progressive summarization is the one to revisit.",
    image: null,
    tags: ["notes", "pkm"],
    category: "Reading",
  },
  {
    id: "b3",
    title: "The Pragmatic Engineer",
    url: "https://newsletter.pragmaticengineer.com",
    description:
      "Deep dives into how real engineering teams work: hiring, promotions, platform migrations, and the trade-offs behind them.",
    image: null,
    tags: ["career", "eng"],
    category: "Dev",
  },
  {
    id: "b4",
    title: "Smitten Kitchen — Winter Recipes",
    url: "https://smittenkitchen.com",
    description:
      "Braises, beans, and one very good chocolate cake. Everything is tested twice and written the way you would explain it to a friend.",
    image: null,
    tags: ["food", "winter"],
    category: "Recipes",
  },
  {
    id: "b5",
    title: "Kyoto in November: A Field Guide",
    url: "https://craigmod.com",
    description:
      "A long walk through the city’s temple gardens and backstreets, timed for the week the maples turn. Bring good shoes.",
    image: null,
    tags: ["japan", "walking"],
    category: "Travel",
  },
  {
    id: "b6",
    title: "Refactoring UI",
    url: "https://www.refactoringui.com",
    description:
      "Tactical visual design advice for developers. Spacing, hierarchy, color, and the tricks that make a layout look intentional.",
    image: null,
    tags: ["ui", "book"],
    category: "Design",
  },
  {
    id: "b7",
    title: "How to Do Great Work",
    url: "https://paulgraham.com/greatwork.html",
    description:
      "On curiosity, taste, and choosing problems that are hard enough to be interesting. Long, but worth reading in one sitting.",
    image: null,
    tags: ["essay", "work"],
    category: "Reading",
  },
  {
    id: "b8",
    title: "MDN — Fetch API",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API",
    description:
      "The reference I keep coming back to. Clean examples for requests, streaming, and the error cases that trip people up.",
    image: null,
    tags: ["web", "reference"],
    category: "Dev",
  },
  {
    id: "b9",
    title: "A Tiny House in the Woods",
    url: "https://www.archdaily.com",
    description:
      "Forty square metres, one window wall, and a wood stove. A reminder that good space is about proportion, not size.",
    image: null,
    tags: ["architecture"],
    category: "Travel",
  },
]

const DATES: Record<string, { created: string; updated: string }> = {
  b1: { created: "2026-11-28T09:00:00.000Z", updated: "2026-11-30T09:00:00.000Z" },
  b2: { created: "2026-11-22T09:00:00.000Z", updated: "2026-11-22T09:00:00.000Z" },
  b3: { created: "2026-11-18T09:00:00.000Z", updated: "2026-11-19T09:00:00.000Z" },
  b4: { created: "2026-11-11T09:00:00.000Z", updated: "2026-11-11T09:00:00.000Z" },
  b5: { created: "2026-11-03T09:00:00.000Z", updated: "2026-11-05T09:00:00.000Z" },
  b6: { created: "2026-10-27T09:00:00.000Z", updated: "2026-10-27T09:00:00.000Z" },
  b7: { created: "2026-10-19T09:00:00.000Z", updated: "2026-10-20T09:00:00.000Z" },
  b8: { created: "2026-10-08T09:00:00.000Z", updated: "2026-10-08T09:00:00.000Z" },
  b9: { created: "2026-09-30T09:00:00.000Z", updated: "2026-10-01T09:00:00.000Z" },
}

export function createSeedBookmarks(): Bookmark[] {
  return SEED.map((bookmark) => {
    const dates = DATES[bookmark.id]
    return {
      ...bookmark,
      createdAt: dates.created,
      updatedAt: dates.updated,
      deleted: false,
    }
  })
}
