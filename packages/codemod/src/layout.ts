import type MagicString from 'magic-string'
import { isUniversalAttribute, type AttributeNode, type DirectiveNode, type ElementNode } from './sfc.ts'

type Edit = (ms: MagicString) => void

/** antd layout tags the codemod rewrites to a `div` with Tailwind utilities. */
const UTILITY_TAGS = new Set(['a-space', 'a-row', 'a-col'])
/** antd layout tags that are only reported: a page shell is rewritten by a person. */
const SHELL_TAGS = new Set(['a-layout', 'a-layout-sider', 'a-layout-content', 'a-layout-header', 'a-layout-footer'])
export const LAYOUT_TAGS = new Set([...UTILITY_TAGS, ...SHELL_TAGS])

/** Directives that work on a plain `div` as they work on the antd component. */
const PLAIN_DIRECTIVES = new Set(['if', 'else-if', 'else', 'for', 'show', 'on', 'memo', 'once', 'cloak'])

// antd's breakpoints (xs < 576 is the base). md is 768px in both antd and Tailwind; the others keep antd's
// widths through arbitrary variants, so a column changes span at the same width as before.
const BREAKPOINTS: Array<[string, string]> = [['sm', 'min-[576px]:'], ['md', 'md:'], ['lg', 'min-[992px]:'], ['xl', 'min-[1200px]:'], ['xxl', 'min-[1600px]:']]
const SPACE_SIZE: Record<string, number> = { small: 8, middle: 16, large: 24 }
const ITEMS: Record<string, string> = { start: 'items-start', end: 'items-end', center: 'items-center', baseline: 'items-baseline', top: 'items-start', middle: 'items-center', bottom: 'items-end', stretch: 'items-stretch' }

/** A Tailwind spacing class for a pixel length: 4px a step, an arbitrary value otherwise. */
const space = (prefix: string, px: number) => (px % 4 === 0 ? `${prefix}-${px / 4}` : `${prefix}-[${px}px]`)

type Value = { kind: 'none' } | { kind: 'value'; value: string | number | number[] | true } | { kind: 'dynamic'; text: string }

/** The value of an attribute, static or bound. A bound literal number or pair of numbers counts as static. */
function readValue(element: ElementNode, name: string): Value {
  for (const prop of element.props) {
    if (prop.type === 6 && prop.name === name) return { kind: 'value', value: prop.value ? prop.value.content : true }
    if (prop.type === 7 && prop.name === 'bind' && prop.arg?.isStatic && prop.arg.content === name) {
      const text = (prop.exp?.content ?? '').trim()
      if (/^-?\d+(\.\d+)?$/.test(text)) return { kind: 'value', value: Number(text) }
      const pair = text.match(/^\[\s*(\d+)\s*,\s*(\d+)\s*\]$/)
      if (pair) return { kind: 'value', value: [Number(pair[1]), Number(pair[2])] }
      if (/^(true|false)$/.test(text)) return { kind: 'value', value: text === 'true' ? true : 'false' }
      if (/^'[^']*'$|^"[^"]*"$/.test(text)) return { kind: 'value', value: text.slice(1, -1) }
      return { kind: 'dynamic', text }
    }
  }
  return { kind: 'none' }
}

/** The name an attribute or `:bind` sets, or null for anything else. */
const boundName = (prop: AttributeNode | DirectiveNode): string | null =>
  prop.type === 6 ? prop.name : prop.name === 'bind' && prop.arg?.isStatic ? prop.arg.content : null

const asNumber = (value: Value): number | null => {
  if (value.kind !== 'value') return null
  const n = typeof value.value === 'number' ? value.value : typeof value.value === 'string' && /^\d+$/.test(value.value) ? Number(value.value) : NaN
  return Number.isFinite(n) ? n : null
}

/**
 * The edits that turn an antd layout element into a `div` with utilities, or the reasons it is left for a person.
 * Like the component rewrite, an element with any reason is not touched at all.
 */
export function planLayout(source: string, element: ElementNode, tag: string): { edits: Edit[]; reasons: string[] } {
  const reasons: string[] = []
  if (SHELL_TAGS.has(tag)) return { edits: [], reasons: ['a page layout shell: rewrite it by hand with Tailwind utilities'] }

  const known = tag === 'a-space' ? ['size', 'direction', 'wrap', 'align'] : tag === 'a-row' ? ['gutter', 'align', 'justify'] : ['span', 'offset', ...BREAKPOINTS.map(([bp]) => bp), 'xs']
  const handled: Array<AttributeNode | DirectiveNode> = []
  let classAttr: AttributeNode | undefined
  for (const prop of element.props) {
    const name = boundName(prop)
    if (prop.type === 6 && prop.name === 'class') classAttr = prop
    else if (name !== null && known.includes(name)) handled.push(prop)
    else if (name !== null && (isUniversalAttribute(name) || name === 'class')) continue
    else if (prop.type === 7 && PLAIN_DIRECTIVES.has(prop.name)) continue
    else reasons.push(`attribute "${name ?? (prop.type === 7 ? (prop.rawName ?? prop.name) : '')}" has no utility mapping`)
  }
  const dynamic = (name: string) => reasons.push(`"${name}" is dynamic or not a number: rewrite it by hand`)

  const classes: string[] = []
  if (tag === 'a-space') {
    const vertical = readValue(element, 'direction')
    const isVertical = vertical.kind === 'value' && vertical.value === 'vertical'
    if (vertical.kind === 'dynamic') dynamic('direction')
    classes.push('inline-flex')
    const align = readValue(element, 'align')
    if (align.kind === 'dynamic' || (align.kind === 'value' && !(String(align.value) in ITEMS))) dynamic('align')
    const items = align.kind === 'value' ? ITEMS[String(align.value)] : undefined
    if (isVertical) classes.push('flex-col', ...(items ? [items] : []))
    else classes.push(items ?? 'items-center')
    const size = readValue(element, 'size')
    if (size.kind === 'none') classes.push('gap-2')
    else if (size.kind === 'value' && Array.isArray(size.value)) classes.push(space('gap-x', size.value[0]!), space('gap-y', size.value[1]!))
    else if (size.kind === 'value' && typeof size.value === 'string' && size.value in SPACE_SIZE) classes.push(space('gap', SPACE_SIZE[size.value]!))
    else if (asNumber(size) !== null) classes.push(`gap-[${asNumber(size)}px]`)
    else dynamic('size')
    const wrap = readValue(element, 'wrap')
    if (wrap.kind === 'value' && wrap.value === true) classes.push('flex-wrap')
    else if (wrap.kind !== 'none' && !(wrap.kind === 'value' && wrap.value === 'false')) dynamic('wrap')
  } else if (tag === 'a-row') {
    classes.push('grid', 'grid-cols-24')
    const gutter = readValue(element, 'gutter')
    if (gutter.kind === 'value' && Array.isArray(gutter.value)) {
      if (gutter.value[0]) classes.push(space('gap-x', gutter.value[0]))
      if (gutter.value[1]) classes.push(space('gap-y', gutter.value[1]))
    } else if (gutter.kind !== 'none') {
      const h = asNumber(gutter)
      if (h === null) dynamic('gutter')
      else if (h) classes.push(space('gap-x', h))
    }
    const align = readValue(element, 'align')
    if (align.kind === 'value' && String(align.value) in ITEMS) classes.push(ITEMS[String(align.value)]!)
    else if (align.kind !== 'none') dynamic('align')
    // The 24 tracks fill the row, so a justify other than start has nothing to move.
    const justify = readValue(element, 'justify')
    if (justify.kind !== 'none' && !(justify.kind === 'value' && justify.value === 'start')) reasons.push(`"justify" has no grid equivalent: rewrite it by hand`)
  } else {
    const span = readValue(element, 'span')
    const xs = readValue(element, 'xs')
    const spanClass = (n: number, prefix = '') => (n === 0 ? `${prefix}hidden` : `${prefix}col-span-${n}`)
    const base = span.kind !== 'none' ? span : xs
    if (span.kind !== 'none' && xs.kind !== 'none') reasons.push('both "span" and "xs" are set: rewrite it by hand')
    const breakpoints = BREAKPOINTS.map(([bp, prefix]) => [bp, prefix, readValue(element, bp)] as const).filter(([, , v]) => v.kind !== 'none')
    let hidden = false
    if (base.kind === 'none') {
      if (breakpoints.length) classes.push('col-span-24')
      else reasons.push('a column without a span: rewrite it by hand')
    } else {
      const n = asNumber(base)
      if (n === null) dynamic(span.kind !== 'none' ? 'span' : 'xs')
      else {
        classes.push(spanClass(n))
        hidden = n === 0
      }
    }
    const offset = readValue(element, 'offset')
    if (offset.kind !== 'none') {
      const n = asNumber(offset)
      if (n === null) dynamic('offset')
      else if (n) classes.push(`col-start-${n + 1}`)
    }
    for (const [bp, prefix, value] of breakpoints) {
      const n = asNumber(value)
      if (n === null) dynamic(bp)
      else classes.push(...(hidden && n ? [`${prefix}block`] : []), spanClass(n, prefix))
    }
  }
  if (reasons.length) return { edits: [], reasons }

  const edits: Edit[] = []
  const nameStart = element.loc.start.offset + 1
  edits.push((ms) => ms.overwrite(nameStart, nameStart + element.tag.length, 'div'))
  if (!element.isSelfClosing) {
    const close = source.lastIndexOf('</', element.loc.end.offset - 1)
    if (close > element.loc.start.offset) edits.push((ms) => ms.overwrite(close + 2, close + 2 + element.tag.length, 'div'))
  }
  for (const prop of handled) {
    let start = prop.loc.start.offset
    while (start > 0 && /\s/.test(source[start - 1]!)) start--
    edits.push((ms) => ms.remove(start, prop.loc.end.offset))
  }
  const utilities = classes.join(' ')
  if (classAttr?.value?.content) {
    const value = classAttr.value
    edits.push((ms) => ms.overwrite(value.loc.start.offset + 1, value.loc.end.offset - 1, `${utilities} ${value.content}`))
  } else if (classAttr) {
    edits.push((ms) => ms.overwrite(classAttr!.loc.start.offset, classAttr!.loc.end.offset, `class="${utilities}"`))
  } else {
    edits.push((ms) => ms.appendLeft(nameStart + element.tag.length, ` class="${utilities}"`))
  }
  return { edits, reasons }
}
