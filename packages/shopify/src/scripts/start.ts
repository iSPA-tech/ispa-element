/**
 * Two blocks of one page may bring the same tag or listener, each in its own file. The first one counts. The names of the listeners are kept on
 * `document`, because the files do not share anything else.
 */
export function define(name: string, tag: CustomElementConstructor): void {
  if (!customElements.get(name)) customElements.define(name, tag)
}

export function once(name: string, start: () => void): void {
  const started = ((document as { ispaStarted?: Set<string> }).ispaStarted ??= new Set())
  if (started.has(name)) return
  started.add(name)
  start()
}
