/**
 * Calls `on` with the current hidden state at once and again each time the document is shown or hidden (a background
 * tab). Returns the cleanup. Used by loops that must not run while nobody can see them.
 */
export function watchDocumentHidden(on: (hidden: boolean) => void): () => void {
  if (typeof document === 'undefined') return () => {}
  const report = () => on(document.hidden)
  document.addEventListener('visibilitychange', report)
  report()
  return () => document.removeEventListener('visibilitychange', report)
}
