export type PageSlot = number | 'prev' | 'next'

/**
 * The page numbers and jump buttons a pagination shows: with up to seven pages (five
 * with `less`) all of them; otherwise the first and last page, the current page with two pages on each side (one
 * with `less`), and a `prev` or `next` jump where pages are left out.
 */
export function pageWindow(current: number, pages: number, less: boolean): PageSlot[] {
  const buffer = less ? 1 : 2
  const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)
  if (pages <= 3 + buffer * 2) return range(1, pages)
  let left = Math.max(1, current - buffer)
  let right = Math.min(current + buffer, pages)
  if (current - 1 <= buffer) right = 1 + buffer * 2
  if (pages - current <= buffer) left = pages - buffer * 2
  const out: PageSlot[] = range(left, right)
  if (current - 1 >= buffer * 2 && current !== 3) out.unshift('prev')
  if (pages - current >= buffer * 2 && current !== pages - 2) out.push('next')
  if (left !== 1) out.unshift(1)
  if (right !== pages) out.push(pages)
  return out
}

/** The page count for a page size: 0 when there are no items. */
export const pageCount = (total: number, size: number): number => (size > 0 ? Math.floor((total - 1) / size) + 1 : 0)

/**
 * The page after a new page size, never past the last one. `item` gives the page that holds the first item on screen,
 * `page` keeps the number of the page.
 */
export const pageAfterResize = (page: number, size: number, next: number, total: number, keep: 'item' | 'page'): number =>
  Math.min(keep === 'item' ? Math.floor(((page - 1) * size) / next) + 1 : page, Math.max(1, pageCount(total, next)))

/** The first and last item number of a page, for `showTotal`. */
export const pageRange = (current: number, size: number, total: number): [number, number] => [total === 0 ? 0 : (current - 1) * size + 1, Math.min(current * size, total)]
