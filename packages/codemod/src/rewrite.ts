import MagicString from 'magic-string'
import { rewriteImports } from './imports.ts'
import { LAYOUT_TAGS, planLayout } from './layout.ts'
import type { ReportRow } from './report.ts'
import type { Rules, TagRule } from './rules.ts'
import {
  antdTag, camelize, elements, hasDefaultContent, hyphenate, isUniversalAttribute, NATIVE_EVENTS, parseVue, pascalize, slotDirective, slotTemplates,
  type AttributeNode, type DirectiveNode, type ElementNode,
} from './sfc.ts'

export type RewriteOptions = {
  /** Limit the run to these antd names (`a-tag`, `message`, `Modal.confirm`). Default: every rule. */
  only?: string[]
}
export type RewriteResult = {
  code: string
  /** Elements rewritten plus import statements changed. */
  rewritten: number
  report: ReportRow[]
}

type Edit = (ms: MagicString) => void

/** A prop name in the style the author used: kebab-case stays kebab-case, camelCase stays camelCase. */
const styled = (name: string, original: string, isStatic: boolean) => (original.includes('-') || (isStatic && original === original.toLowerCase()) ? hyphenate(name) : name)

/**
 * The edits that turn one antd element into its element component, or the reasons it cannot be rewritten.
 * An element with any reason is left exactly as it is: a half-rewritten element would be wrong in a way nobody sees.
 */
function planElement(source: string, element: ElementNode, rule: TagRule): { edits: Edit[]; reasons: string[] } {
  const edits: Edit[] = []
  const reasons: string[] = []
  const unsupported = (kind: string, name: string) => reasons.push(rule.unsupported.has(name) ? `unsupported ${kind} "${name}" (listed in the contract)` : `${kind} "${name}" has no mapping`)

  const mapProp = (name: string): string | null => {
    if (rule.unsupported.has(name) || !(name in rule.props)) {
      unsupported('prop', name)
      return null
    }
    return rule.props[name]!
  }
  const mapSlot = (name: string): string | null => {
    if (rule.unsupported.has(name)) return unsupported('slot', name), null
    if (name in rule.slots) return rule.slots[name]!
    if (name === 'default') return 'default'
    return unsupported('slot', name), null
  }
  // The element names the page sets, so an attribute the contract adds is not written twice.
  const present = new Set<string>()
  /** A static value the contract's table changes: `size="small"` becomes `size="xs"`. */
  const mapStaticValue = (antdName: string, value: AttributeNode['value']) => {
    const table = rule.values[antdName]
    // `'*'` in a table is the value for anything the table does not list.
    const next = value && table && (table[value.content] ?? table['*'])
    // The location covers the quotes.
    if (value && next !== undefined && next !== value.content) edits.push((ms) => ms.overwrite(value.loc.start.offset + 1, value.loc.end.offset - 1, next))
  }
  /**
   * A bound value of a prop that has a table. Only a literal that is a value of the expression is changed: the
   * whole expression, a branch of a ternary, or a fallback after `||` or `??`
   * (`compact ? 'small' : 'middle'`, `size || 'small'`). A literal that is compared or passed to a call
   * (`status === 'pending' ? 'primary' : 'default'`) is data of the page and stays as it is. An expression
   * without a value literal cannot be checked.
   */
  const mapBoundValue = (antdName: string, exp: DirectiveNode['exp']) => {
    const table = rule.values[antdName]
    if (!table || !exp) return
    const text = exp.content
    const values = [...text.matchAll(/(['"`])([^'"`]*)\1/g)].filter((literal) => {
      const before = text.slice(0, literal.index).trimEnd()
      const after = text.slice(literal.index + literal[0].length).trimStart()
      const opens = before === '' || /(?:\?|:|\|\||\?\?|\()$/.test(before)
      // After `(` only a parenthesised value counts, not a call argument: what stands before the `(` decides.
      const call = /[\w$\])]\s*\($/.test(before)
      const closes = after === '' || /^(?::|\)|\|\||\?\?)/.test(after)
      return opens && !call && closes
    })
    if (!values.length) return void reasons.push(`bound "${antdName}": its value cannot be checked against the contract's value table`)
    for (const literal of values) {
      const next = table[literal[2]!] ?? table['*']
      if (next === undefined || next === literal[2]) continue
      const start = exp.loc.start.offset + literal.index + 1
      edits.push((ms) => ms.overwrite(start, start + literal[2]!.length, next))
    }
  }

  const renameSlot = (directive: DirectiveNode) => {
    if (directive.arg && !directive.arg.isStatic) return void reasons.push('dynamic slot name: the slot cannot be checked')
    const name = directive.arg?.content ?? 'default'
    const mapped = mapSlot(name)
    if (mapped === null || mapped === name) return
    const arg = directive.arg
    if (arg) edits.push((ms) => ms.overwrite(arg.loc.start.offset, arg.loc.end.offset, mapped))
    // `v-slot="props"` without a name: the name is added.
    else edits.push((ms) => ms.overwrite(directive.loc.start.offset, directive.loc.start.offset + 'v-slot'.length, `v-slot:${mapped}`))
  }

  for (const prop of element.props) {
    if (prop.type === 6) {
      if (isUniversalAttribute(prop.name)) continue
      const mapped = mapProp(camelize(prop.name))
      if (mapped === null) continue
      present.add(mapped)
      mapStaticValue(camelize(prop.name), prop.value)
      if (mapped === camelize(prop.name)) continue
      edits.push((ms) => ms.overwrite(prop.nameLoc.start.offset, prop.nameLoc.end.offset, styled(mapped, prop.name, true)))
      continue
    }
    const arg = prop.arg
    if (prop.name === 'slot') {
      renameSlot(prop)
      continue
    }
    if (prop.name !== 'bind' && prop.name !== 'on' && prop.name !== 'model') continue // v-if, v-for, v-show, custom directives
    if (!arg) {
      if (prop.name === 'bind') reasons.push('object v-bind: the attributes cannot be checked')
      else if (prop.name === 'on') reasons.push('object v-on: the events cannot be checked')
      else reasons.push('v-model without an argument has no mapping')
      continue
    }
    if (!arg.isStatic) {
      reasons.push(`dynamic ${prop.name === 'on' ? 'event' : 'attribute'} name: it cannot be checked`)
      continue
    }

    if (prop.name === 'on') {
      const raw = arg.content
      const update = raw.startsWith('update:') ? raw.slice('update:'.length) : null
      const name = update === null ? camelize(raw) : `update:${camelize(update)}`
      let mapped: string | null = null
      if (rule.unsupported.has(name)) unsupported('event', name)
      else if (name in rule.events) mapped = rule.events[name]!
      else if (update !== null && camelize(update) in rule.props) mapped = `update:${rule.props[camelize(update)]}`
      else if (NATIVE_EVENTS.has(name)) mapped = name
      else unsupported('event', name)
      if (mapped !== null && mapped !== name) {
        const text = mapped.startsWith('update:') ? mapped : styled(mapped, raw, false)
        edits.push((ms) => ms.overwrite(arg.loc.start.offset, arg.loc.end.offset, text))
      }
      continue
    }

    if (prop.name === 'bind' && isUniversalAttribute(arg.content)) continue
    const mapped = mapProp(camelize(arg.content))
    if (mapped === null) continue
    present.add(mapped)
    if (prop.name === 'bind') mapBoundValue(camelize(arg.content), prop.exp)
    if (prop.name === 'model' && mapped === 'modelValue') {
      // `v-model:checked` becomes plain `v-model`; modifiers after the argument stay.
      edits.push((ms) => ms.remove(arg.loc.start.offset - 1, arg.loc.end.offset))
    } else if (mapped !== camelize(arg.content)) {
      edits.push((ms) => ms.overwrite(arg.loc.start.offset, arg.loc.end.offset, styled(mapped, arg.content, false)))
    }
  }

  const templates = slotTemplates(element)
  for (const template of templates) renameSlot(slotDirective(template)!)

  // Tag name, opening and closing.
  const pascal = /^A[A-Z]/.test(element.tag)
  const name = pascal ? `I${pascalize(rule.id)}` : `i-${rule.id}`
  const start = element.loc.start.offset
  edits.push((ms) => ms.overwrite(start + 1, start + 1 + element.tag.length, name))
  // Attributes the contract adds (`type="password"` for a-input-password), right after the tag name.
  const added = Object.entries(rule.adds).filter(([attribute]) => !present.has(attribute))
  if (added.length) edits.push((ms) => ms.appendRight(start + 1 + element.tag.length, added.map(([attribute, value]) => ` ${hyphenate(attribute)}="${value}"`).join('')))
  if (!element.isSelfClosing) {
    // The search starts one character before the element's end: at the end itself, the next thing in the file can
    // be the parent's closing tag, when the two tags touch.
    const close = source.lastIndexOf('</', element.loc.end.offset - 1)
    edits.push((ms) => ms.overwrite(close + 2, close + 2 + element.tag.length, name))

    // Default content that belongs in a named slot of the element component.
    const target = rule.slots.default
    if (target && target !== 'default' && hasDefaultContent(element) && !slotDirective(element)) {
      if (templates.length) reasons.push(`default content next to named slots: it must move into the "${target}" slot by hand`)
      else {
        const lastProp = element.props.reduce((max, p) => Math.max(max, p.loc.end.offset), start + 1 + element.tag.length)
        const open = source.indexOf('>', lastProp) + 1
        edits.push((ms) => ms.appendRight(open, `<template #${target}>`))
        edits.push((ms) => ms.appendLeft(close, '</template>'))
      }
    }
  }
  return { edits, reasons }
}

/**
 * Rewrite one file. In a `.vue` file, antd elements named by the rules become element components and the script
 * blocks get their imports moved; a `.js` or `.ts` file gets its imports moved. Text outside the rewritten parts
 * is not touched.
 */
export function rewriteSource(source: string, file: string, rules: Rules, options: RewriteOptions = {}): RewriteResult {
  const ms = new MagicString(source)
  const report: ReportRow[] = []
  let rewritten = 0

  if (!file.endsWith('.vue')) {
    rewritten += rewriteImports(ms, source, { start: 0, end: source.length }, file, rules, options.only, report)
    return { code: rewritten ? ms.toString() : source, rewritten, report }
  }

  const parsed = parseVue(source, file)
  if (parsed.error) return { code: source, rewritten: 0, report: [{ file, line: 1, tag: '', reason: `the file could not be parsed: ${parsed.error}` }] }

  // A `<script setup>` binding wins over a registered component: with `iAlert` in scope, Vue renders that binding
  // for `<i-alert>`. An element whose new tag meets such a name is left alone and reported.
  const setupCode = parsed.scripts.filter((script) => script.setup).map((script) => source.slice(script.start, script.end)).join('\n')
  // `import { iAlert as notify }` binds `notify`, not `iAlert`.
  const bound = (name: string) => new RegExp(`(?<![\\w$.])${name}(?![\\w$])(?!\\s+as\\s)`).test(setupCode)

  for (const element of elements(parsed.template)) {
    const antd = antdTag(element.tag)
    // Layout tags have no component: they become a div with Tailwind utilities (see layout.ts).
    if (antd && LAYOUT_TAGS.has(antd)) {
      if (options.only && !options.only.includes(antd)) continue
      const { edits, reasons } = planLayout(source, element, antd)
      for (const reason of reasons) report.push({ file, line: element.loc.start.line, tag: antd, reason })
      if (!reasons.length) {
        for (const edit of edits) edit(ms)
        rewritten++
      }
      continue
    }
    const rule = antd ? rules.tags.get(antd) : undefined
    if (!antd || !rule || (options.only && !options.only.includes(antd))) continue
    const binding = camelize(`i-${rule.id}`)
    if (bound(binding)) {
      report.push({ file, line: element.loc.start.line, tag: antd, reason: `the script binds "${binding}", which Vue would render for <i-${rule.id}>: rename the binding, then run again` })
      continue
    }
    const { edits, reasons } = planElement(source, element, rule)
    if (reasons.length) {
      for (const reason of reasons) report.push({ file, line: element.loc.start.line, tag: antd, reason })
      continue
    }
    for (const edit of edits) edit(ms)
    rewritten++
  }
  for (const script of parsed.scripts) rewritten += rewriteImports(ms, source, script, file, rules, options.only, report)

  return { code: rewritten ? ms.toString() : source, rewritten, report }
}
