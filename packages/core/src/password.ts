export type PasswordRule = { id: string; test: (value: string) => boolean }

export type PasswordCheck = { passed: string[]; score: 0 | 1 | 2 | 3 | 4 }

// Letters are compared against their own upper and lower case form, so Vietnamese letters (`ậ`, `Ẩ`) count as letters.
// The value is put in composed form first, so `a` plus two combining marks reads like `ậ`.
const chars = (value: string) => [...value.normalize('NFC')]
const isLower = (c: string) => c === c.toLocaleLowerCase() && c !== c.toLocaleUpperCase()
const isUpper = (c: string) => c === c.toLocaleUpperCase() && c !== c.toLocaleLowerCase()

/** The five rules a password is judged by: `length`, `lower`, `upper`, `number`, `symbol`. */
export function defaultPasswordRules(minLength: number): PasswordRule[] {
  const min = Number.isFinite(minLength) ? Math.max(0, Math.floor(minLength)) : 8
  return [
    { id: 'length', test: (v) => chars(v).length >= min },
    { id: 'lower', test: (v) => chars(v).some(isLower) },
    { id: 'upper', test: (v) => chars(v).some(isUpper) },
    { id: 'number', test: (v) => /\p{Nd}/u.test(v) },
    { id: 'symbol', test: (v) => /[^\p{L}\p{N}\p{M}\s]/u.test(v) },
  ]
}

/**
 * Which rules a value passes and a score. The score is 0 for an empty value, else `passed - 1` (at most 4, at least 0),
 * and never above 1 while the `length` rule is in the list and fails.
 */
export function checkPassword(value: string, rules: PasswordRule[]): PasswordCheck {
  const text = typeof value === 'string' ? value : ''
  const passed = rules.filter((rule) => rule.test(text)).map((rule) => rule.id)
  if (text === '') return { passed, score: 0 }
  let score = Math.min(4, Math.max(0, passed.length - 1))
  if (rules.some((rule) => rule.id === 'length') && !passed.includes('length')) score = Math.min(score, 1)
  return { passed, score: score as PasswordCheck['score'] }
}

/** The level shown: 0 for an empty value (nothing to judge), else the score raised to at least 1 (Weak) up to 4 (Strong). */
export function passwordLevel(value: string, score: number): 0 | 1 | 2 | 3 | 4 {
  if (!value) return 0
  return Math.min(4, Math.max(1, Math.floor(score))) as 1 | 2 | 3 | 4
}
