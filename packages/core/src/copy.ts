/**
 * Put `text` on the clipboard. Uses the async Clipboard API where the page is a secure context, and the old
 * `execCommand('copy')` route through an off-screen textarea where it is missing or refused. Resolves true when one
 * of them worked, false when neither did or the text is empty (the caller then asks the visitor to copy by hand). The focus returns to
 * where it was.
 */
export async function copyText(text: string): Promise<boolean> {
  // Nothing to copy (a selector that matched nothing): the visitor's clipboard is left alone.
  if (text === '') return false
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Refused (no permission, not focused): try the fallback below.
    }
  }
  const active = document.activeElement as HTMLElement | null
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0'
  document.body.append(area)
  area.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  active?.focus?.()
  return ok
}
