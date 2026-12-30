import { checkPassword, defaultPasswordRules, onRestored, passwordLevel } from '@ispa-tech/element-core'
import { onFormReset } from './form-reset.ts'

export type PasswordStrengthOptions = {
  /** The id of the input to follow. */
  for?: string
  /** A password to judge when there is no input to follow. */
  value?: string
  /** The number for the length rule. Default 8. */
  minLength?: number
  /** The four level words, Weak to Strong. */
  levels?: string[]
}

const TONES = ['off', 'danger', 'warning', 'warning', 'success'] as const

/**
 * `x-data="ispaPasswordStrength({ for, minLength, levels })"` on the root of a `<x-ispa::password-strength>`. It follows
 * the input with the id `for` (its value now, then every `input` event; `value` is used when there is no such input) and keeps `level` (0 for an empty value, else 1
 * to 4), `word` (the level word, empty when the value is empty), `tone(n)` for segment n and `isMet(id)` for a rule row.
 */
export function ispaPasswordStrength(options: PasswordStrengthOptions = {}) {
  const rules = defaultPasswordRules(options.minLength ?? 8)
  let input: HTMLInputElement | null = null
  let stops: Array<() => void> = []
  return {
    level: 0,
    word: '',
    passed: [] as string[],
    init(this: { level: number; word: string; passed: string[] }) {
      const self = this
      input = options.for ? (document.getElementById(options.for) as HTMLInputElement | null) : null
      const read = () => {
        const value = input ? input.value : (options.value ?? '')
        const result = checkPassword(value, rules)
        self.passed = result.passed
        self.level = passwordLevel(value, result.score)
        self.word = self.level === 0 ? '' : (options.levels?.[self.level - 1] ?? '')
      }
      const field = input
      field?.addEventListener('input', read)
      if (field) stops = [() => field.removeEventListener('input', read), onFormReset(field, read), onRestored(field, read)]
      read()
    },
    tone(this: { level: number }, n: number) {
      return n <= this.level ? TONES[this.level] : 'off'
    },
    isMet(this: { passed: string[] }, id: string) {
      return this.passed.includes(id)
    },
    destroy() {
      for (const stop of stops) stop()
    },
  }
}
