// What a page does to search on its server: it asks for each text, and drops an answer that a later question overtook.
export type Option = { value: string; label: string }
export function searcher(show: (options: Option[]) => void, busy: (on: boolean) => void) {
  let last = 0
  return async (text: string) => {
    const mine = ++last
    busy(true)
    const answer = (await (await fetch(`/data-integrity-search?q=${encodeURIComponent(text)}`)).json()) as string[]
    if (mine !== last) return
    show(answer.map((label) => ({ value: label.toLowerCase().replaceAll(' ', '-'), label })))
    busy(false)
  }
}
