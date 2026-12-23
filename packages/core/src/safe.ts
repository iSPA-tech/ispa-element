/**
 * Values that come from data and end up in `href` or `style`. Framework-free. The Blade package has a PHP port
 * (`Support::safeHref`, `Support::cssColor`); both read the cases in `packages/contracts/fixtures/safe-values.json`.
 */

/**
 * The address when it is safe to put in `href`, else undefined: empty text and the schemes that run code (`javascript:`, `vbscript:`,
 * `data:`) are dropped. Browsers ignore control characters and spaces around and inside a scheme, so they are removed before the check.
 */
export function safeHref(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  // eslint-disable-next-line no-control-regex
  const bare = value.replace(/[\u0000-\u0020]+/g, '')
  return bare === '' || /^(?:javascript|vbscript|data):/i.test(bare) ? undefined : value.trim()
}

/**
 * The colour when it is a hex colour (3, 4, 6 or 8 digits) or an `rgb()`/`rgba()` of plain numbers, else undefined. Nothing else passes, so
 * the text cannot carry a second declaration into a `style` attribute written on the server.
 */
export function cssColor(value: unknown): string | undefined {
  const text = typeof value === 'string' ? value.trim() : ''
  return /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\([\d\s.,%/]+\))$/i.test(text) ? text : undefined
}
