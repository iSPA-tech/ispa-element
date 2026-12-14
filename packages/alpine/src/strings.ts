/**
 * A string of the page for UI that JavaScript builds (the confirm dialog, the notification host). The Blade layout writes
 * the lang strings it needs once, with `<x-ispa::strings />`:
 * `<script type="application/json" data-ispa-strings>{"confirm.ok":"OK","confirm.cancel":"Cancel","notification.dismiss":"Dismiss"}</script>`.
 * An `data-ispa-strings` attribute on `<html>` with the same JSON is read too, when there is no usable tag.
 * Without either the English fallback is used, as the Vue adapter does with `config.t(key, fallback)`.
 */
function readJson(raw: string | null | undefined): Record<string, unknown> | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null
  } catch {
    // Not JSON: this source has nothing to give.
    return null
  }
}

export function uiString(key: string, fallback: string): string {
  const sources = [readJson(document.querySelector('script[data-ispa-strings]')?.textContent), readJson(document.documentElement.dataset.ispaStrings)]
  for (const source of sources) {
    const value = source?.[key]
    if (typeof value === 'string' && value) return value
  }
  return fallback
}
