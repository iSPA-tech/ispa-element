// The values of the pages for packages/gate/src/browser-lifecycle.spec.ts, the same in every adapter.
export const FIRST = { title: 'Dune', notes: 'Old', secret: '', copies: 1, agree: false, genre: 'novel', lent: false, score: 20, rating: 2, shelf: 'a', due: '2026-01-15' }
export type Values = typeof FIRST
export const GENRES = [{ value: 'novel', label: 'Novel' }, { value: 'essay', label: 'Essay' }]
export const SHELVES = [{ value: 'a', label: 'Shelf A' }, { value: 'b', label: 'Shelf B' }, { value: 'c', label: 'Shelf C' }]
/** Where a form is really sent: the dev server answers with a page. */
export const SENT = '/browser-lifecycle/sent'
