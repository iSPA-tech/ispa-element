import type { AstroGlobal } from 'astro'

type Page = Pick<AstroGlobal, 'request' | 'locals'>

const counts = new WeakMap<Request, number>()
/** An id for a part that another part names. It counts anew for each page, so a page is the same in every build. */
export function newId({ request }: Page): string {
  const next = (counts.get(request) ?? 0) + 1
  counts.set(request, next)
  return `i-${next}`
}

/**
 * A text in the language of the page. A middleware sets `context.locals.ispaTexts`: an object with the keys of the other packages, for example
 * `{ 'ispa.modal.close': 'Đóng' }`.
 */
export function textOf({ locals }: Page, key: string, fallback: string): string {
  return (locals as { ispaTexts?: Record<string, string> }).ispaTexts?.[key] ?? fallback
}

/** The language of the page when the site uses the i18n routing of Astro, for the numbers and dates of a component. */
export const localeOf = (page: Pick<AstroGlobal, 'currentLocale'>): string | undefined => page.currentLocale?.replace('_', '-')
