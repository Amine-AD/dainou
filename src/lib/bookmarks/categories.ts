import type { Category, CategoryMeta } from "./types"

export const CATEGORIES: CategoryMeta[] = [
  {
    name: "Design",
    emoji: "🎨",
    gradient: "linear-gradient(135deg,#e6ecff,#f6f8ff 55%,#d3ddff)",
  },
  {
    name: "Dev",
    emoji: "🧰",
    gradient: "linear-gradient(135deg,#e7f0ee,#f5faf8 55%,#d3e6df)",
  },
  {
    name: "Reading",
    emoji: "📖",
    gradient: "linear-gradient(135deg,#f7ecdc,#fdf7ef 55%,#eedcc4)",
  },
  {
    name: "Recipes",
    emoji: "🍲",
    gradient: "linear-gradient(135deg,#ffe6dc,#fff5ef 55%,#ffd3c2)",
  },
  {
    name: "Travel",
    emoji: "🧭",
    gradient: "linear-gradient(135deg,#e3ecf3,#f3f8fb 55%,#cfe0ea)",
  },
]

const FALLBACK = CATEGORIES[0]

export function categoryMeta(name: Category | string): CategoryMeta {
  return CATEGORIES.find((category) => category.name === name) ?? FALLBACK
}
