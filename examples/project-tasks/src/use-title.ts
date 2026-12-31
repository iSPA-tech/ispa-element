import { useEffect } from 'react'

/** The title of `index.html`, which a link preview shows as well. */
const HOME = document.title
export function useTitle(title?: string) {
  useEffect(() => void (document.title = title ? `${title} · Project Tasks` : HOME), [title])
}
