/**
 * A string of the page for UI that JavaScript builds (the confirm dialog, the notification host). The Blade layout
 * writes the lang strings it needs as JSON on the root element:
 * `<html data-ispa-strings='{"confirm.ok":"OK","confirm.cancel":"Cancel","notification.dismiss":"Dismiss"}'>`.
 * Without it the English fallback is used, as the Vue adapter does with `config.t(key, fallback)`.
 */
export function uiString(key: string, fallback: string): string {
  try {
    const raw = document.documentElement.dataset.ispaStrings
    const value = raw ? (JSON.parse(raw) as Record<string, unknown>)[key] : undefined
    if (typeof value === 'string' && value) return value
  } catch {
    // Not JSON: use the fallback.
  }
  return fallback
}
