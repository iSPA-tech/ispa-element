/**
 * What a one-time code field keeps of what was typed, pasted or autofilled: whitespace, dashes and any character
 * the field does not allow are dropped, letters are upper-cased in `alphanumeric` mode, and the rest is cut to `length`.
 */
export function sanitizeOtp(raw: string, length: number, kind: 'numeric' | 'alphanumeric'): string {
  const size = Number.isFinite(length) ? Math.max(0, Math.floor(length)) : 0
  const allowed = kind === 'alphanumeric' ? /[A-Za-z0-9]/ : /[0-9]/
  const kept = [...String(raw ?? '')].filter((char) => allowed.test(char)).join('')
  return (kind === 'alphanumeric' ? kept.toUpperCase() : kept).slice(0, size)
}

/** The cell that takes the next character: the first empty one, or the last cell when the code is complete. */
export function activeCell(value: string, length: number): number {
  return Math.max(0, Math.min(String(value ?? '').length, Math.floor(length) - 1))
}
