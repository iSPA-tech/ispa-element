// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { RULE_MESSAGES } from '@ispa-tech/element-core'
import { describe, expect, it } from 'vitest'
import { textsOf } from '../src/config'
import en from '../src/locale/en'
import vi from '../src/locale/vi'

const src = path.resolve(import.meta.dirname, '../src')
const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(ts|vue)$/.test(file) && !file.startsWith('locale'))
  .map((file) => file.split(path.sep).join('/'))

// Comments name keys without asking for them. Only comments that start a line are dropped, so a `/*` inside a string stays.
const read = (file: string) => readFileSync(path.join(src, file), 'utf8').replace(/<!--[\s\S]*?-->|^\s*\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')

/** The arguments of the call whose `(` ends just before `from`. */
function argsAt(code: string, from: number): string[] {
  const args: string[] = []
  let depth = 0
  let quote = ''
  let start = from
  for (let i = from; i < code.length; i++) {
    const c = code[i]!
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
    } else if (c === "'" || c === '"' || c === '`') quote = c
    else if ('([{'.includes(c)) depth++
    else if (depth > 0 && ')]}'.includes(c)) depth--
    else if (depth === 0 && (c === ',' || c === ')')) {
      args.push(code.slice(start, i).trim())
      start = i + 1
      if (c === ')') break
    }
  }
  return args
}

const unquote = (arg: string) => /^'((?:[^'\\]|\\.)*)'$/.exec(arg)?.[1]?.replace(/\\(.)/g, '$1')

/** `'a'`, or `condition ? 'a' : 'b'`. */
function literals(arg: string): string[] | undefined {
  const one = unquote(arg)
  if (one !== undefined) return [one]
  const two = /\?\s*('(?:[^'\\]|\\.)*')\s*:\s*('(?:[^'\\]|\\.)*')$/.exec(arg)
  return two ? [unquote(two[1]!)!, unquote(two[2]!)!] : undefined
}

/** The `name: 'text'` pairs of `const <name> ... = { ... }` in a source file. */
function record(file: string, name: string): [string, string][] {
  const body = new RegExp(`const ${name}\\b[^=]*= \\{((?:'[^']*'|[^}'])*)\\}`).exec(read(file))![1]!
  return [...body.matchAll(/(\w+): '([^']*)'/g)].map((m) => [m[1]!, m[2]!])
}
const under = (prefix: string, pairs: [string, string][]) => pairs.map(([key, text]): [string, string] => [prefix + key, text])

const strength = 'components/i-password-strength.vue'
const themes = () => [...read('components/i-theme-switch.vue').matchAll(/value: '(\w+)', fallback: '([^']+)'/g)].map((m): [string, string] => [m[1]!, m[2]!])
const levels = () => {
  const [, keys, texts] = /text\(\[([^\]]+)\]\[[^\]]+\]!, \[([^\]]+)\]/.exec(read(strength))!
  const list = (s: string) => [...s.matchAll(/'([^']+)'/g)].map((m) => m[1]!)
  return list(keys!).map((key, i): [string, string] => [key, list(texts!)[i]!])
}
const embeds = () => [...read('components/i-embed.vue').matchAll(/\['([\w-]+)', '([^']*\{title\}[^']*)'\]/g)].map((m): [string, string] => [m[1]!, m[2]!])

/** Call sites whose key or text is made at run time: `file | key | text` as written, and what they can ask for. */
const DYNAMIC: Record<string, () => [string, string][]> = {
  'components/i-form-item.vue | `ispa.form.${key}` | text': () => under('ispa.form.', Object.entries(RULE_MESSAGES)),
  'components/i-theme-switch.vue | option.value | option.fallback': () => under('ispa.theme-switch.', themes()),
  'components/i-countdown.vue | u | WORD[u]': () => under('ispa.countdown.', record('components/i-countdown.vue', 'WORD')),
  'components/i-sortable-list.vue | note | FALLBACKS[note]': () => under('ispa.sortable-list.', record('components/i-sortable-list.vue', 'FALLBACKS')),
  [`${strength} | id | FALLBACKS[id]!`]: () => under('ispa.password-strength.', record(strength, 'FALLBACKS')),
  [`${strength} | ['weak', 'fair', 'good', 'strong'][level.value - 1]! | ['Weak', 'Fair', 'Good', 'Strong'][level.value - 1]!`]: () => under('ispa.password-strength.', levels()),
  'components/i-embed.vue | `ispa.embed.${key}` | fallback': () => under('ispa.embed.', embeds()),
  // The name of a row control: `nameOfRow` passes its own two arguments on.
  'components/i-table.vue | key | fallback': () =>
    under('ispa.table.', [...read('components/i-table.vue').matchAll(/nameOfRow\('(\w+)', '([^']+)'/g)].map((m): [string, string] => [m[1]!, m[2]!])),
  // Not listable: the application names its own rows (`item.key`), and the fallback is that name in words.
  'components/i-attention-strip.vue | KEY + item.key | inWords(item.key)': () => [],
}

// `const name = (key, fallback) => … config.t(<prefix + key>, fallback)`: calls of `name` ask for `prefix + key`.
const HELPER = /const (\w+) = \([^\n]*\bfallback\b[^\n]*=>\s*[^\n]*?config\.t\((?:key|`([\w.-]*)\$\{key\}`), fallback\)/g

function collect() {
  const asked: { key: string; text: string; file: string }[] = []
  const unknown: string[] = []
  const used = new Set<string>()
  for (const file of files) {
    const code = read(file)
    const helpers = new Map([...code.matchAll(HELPER)].map((m) => [m[1]!, m[2] ?? '']))
    if (/const \{[^}]*\bt\b[^}]*\} = usePickerBase\(/.test(code)) helpers.set('t', '')
    const names = ['config\\.t', ...helpers.keys()].join('|')
    for (const call of code.matchAll(new RegExp(`(?<![\\w$.])(${names})\\(`, 'g'))) {
      const prefix = helpers.get(call[1]!) ?? ''
      let [key = '', text = ''] = argsAt(code, call.index + call[0].length)
      // The line that defines a helper.
      if (call[1] === 'config.t' && text === 'fallback' && (key === 'key' || /^`[\w.-]*\$\{key\}`$/.test(key)) && [...helpers.values()].some((p) => key === (p ? `\`${p}\${key}\`` : 'key'))) continue
      const site = `${file} | ${key} | ${text}`
      if (DYNAMIC[site]) {
        used.add(site)
        for (const [k, t] of DYNAMIC[site]()) asked.push({ key: k, text: t, file })
        continue
      }
      const joined = /^KEY \+ ('.*')$/.exec(key)
      const head = joined ? (/const KEY = '([^']+)'/.exec(code)?.[1] ?? '') : prefix
      const keys = literals(joined ? joined[1]! : key)
      const texts = literals(text)
      if (!keys || !texts || keys.length !== texts.length) unknown.push(site)
      else keys.forEach((k, i) => asked.push({ key: head + k, text: texts[i]!, file }))
    }
  }
  asked.push(...pickerTexts())
  return { asked, unknown, used }
}

/** Why the pickers refuse a text: core asks for these with the `text` that the control hands on. */
function pickerTexts() {
  const file = 'pickers/use-date-field.ts'
  expect(read(file)).toContain('readPickerText(')
  const code = readFileSync(path.resolve(src, '../../core/src/picker-draft.ts'), 'utf8')
  const calls = [...code.matchAll(/\btext\((`[^`]*`|'[^']*'), '([^']*)'\)/g)]
  // Each call is read: one in another form would be a text that nobody translates.
  expect(calls).toHaveLength([...code.matchAll(/\btext\(['`]/g)].length)
  return calls.flatMap(([, key, text]) => (key!.includes('${kind}') ? ['datepicker', 'timepicker'] : ['']).map((kind) => ({ key: key!.slice(1, -1).replace('${kind}', kind), text: text!, file })))
}

const { asked, unknown, used } = collect()
const wanted = new Map(asked.map((a) => [a.key, a.text]))
const placeholders = (text: string) => (text.match(/\$?\{\w+\}/g) ?? []).sort()

describe('text packs', () => {
  it('reads every call that asks for a text', () => {
    expect(unknown).toEqual([])
    expect([...used].sort()).toEqual(Object.keys(DYNAMIC).sort())
    for (const make of Object.values(DYNAMIC).slice(0, -1)) expect(make().length).toBeGreaterThan(1)
    // Every `ispa.` key written whole in the sources was picked up by a call.
    const written = files.flatMap((file) => [...read(file).matchAll(/'(ispa\.[\w-]+\.[\w-]+)'/g)].map((m) => m[1]!))
    expect(written.filter((key) => !wanted.has(key))).toEqual([])
  })

  it('has one English text per key in the sources', () => {
    expect(asked.filter((a) => wanted.get(a.key) !== a.text)).toEqual([])
  })

  it.each([
    ['en', en],
    ['vi', vi],
  ])('%s has every key and no other', (_name, pack) => {
    expect([...wanted.keys()].filter((key) => !pack[key])).toEqual([])
    expect(Object.keys(pack).filter((key) => !wanted.has(key))).toEqual([])
  })

  it('en is the text in the sources', () => {
    expect(en).toEqual(Object.fromEntries(wanted))
  })

  it('vi keeps the placeholders of en', () => {
    expect(Object.keys(en).filter((key) => String(placeholders(en[key]!)) !== String(placeholders(vi[key] ?? '')))).toEqual([])
  })

  it('textsOf gives the pack text, and the fallback for a key the pack does not have', () => {
    const t = textsOf({ 'ispa.modal.close': 'Đóng' })
    expect(t('ispa.modal.close', 'Close')).toBe('Đóng')
    expect(t('text.dashboard.attention.posts_pending', 'Posts pending')).toBe('Posts pending')
    expect(t('toString', 'x')).toBe('x')
  })
})
