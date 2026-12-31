// What the pages of packages/gate/src/server-search.spec.ts share: a server that answers when the test says so.
export type Person = { value: string; label: string }
const NAMES = ['Anna', 'Alan', 'Abby', 'Bob', 'Bella', 'Đặng Thị Ngọc Hân', 'Nguyễn Minh Vương']
/** What the server finds. A text that no name holds has an empty answer. */
export const find = (query: string): Person[] => NAMES.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase())).map((name) => ({ value: name.toLowerCase(), label: name }))

/** `&signal=`: what the page tells the component. `none`: only new options. `loading`: also that a request runs. `query`: also which text the options answer. */
export const signal = new URLSearchParams(location.search).get('signal') ?? 'none'
/** `&kind=`: `select`, `multiple`, `tags` or `auto` (auto-complete, Vue only). */
export const kind = new URLSearchParams(location.search).get('kind') ?? 'select'

export interface SearchWindow {
  /** Every text that the component asked for. */
  asked: string[]
  /** The answer for a text arrives, also one that is late. */
  answer: (query: string) => void
  /** The answer for a text is the very list that is shown already, as from a cache. */
  same: (query: string) => void
  /** The request fails: loading ends and the options stay. */
  fail: () => void
  /** The field leaves the page. */
  leave: () => void
}
export const tools = window as unknown as SearchWindow
tools.asked = []
