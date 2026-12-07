export const CATEGORY_NAMES = [
  "Design",
  "Dev",
  "Reading",
  "Recipes",
  "Travel",
] as const

export type Category = (typeof CATEGORY_NAMES)[number]

export interface Bookmark {
  id: string
  url: string
  title: string
  description: string
  image?: string | null
  tags: string[]
  category: Category
  createdAt: string
  updatedAt: string
  deleted: boolean
}

export interface BookmarksFile {
  version: 1
  bookmarks: Bookmark[]
}

export interface CategoryMeta {
  name: Category
  emoji: string
  gradient: string
}
