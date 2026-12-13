import { parse } from '@vue/compiler-sfc'

// The template AST of @vue/compiler-sfc, reduced to what the codemod reads. Offsets are positions in the whole file.
export type Loc = { start: { offset: number; line: number }; end: { offset: number } }
export type AttributeNode = { type: 6; name: string; loc: Loc; nameLoc: Loc; value?: { content: string; loc: Loc } }
export type DirectiveNode = {
  type: 7
  /** `bind`, `on`, `model`, `slot`, `if`, ... */
  name: string
  rawName?: string
  arg?: { content: string; isStatic: boolean; loc: Loc }
  exp?: { content: string; loc: Loc }
  loc: Loc
}
export type ElementNode = { type: 1; tag: string; isSelfClosing?: boolean; props: Array<AttributeNode | DirectiveNode>; children: TemplateNode[]; loc: Loc }
export type TemplateNode = ElementNode | { type: 2 | 3 | 5; content?: unknown; loc: Loc }

export type ParsedFile = {
  /** Root nodes of the template, or an empty list when there is no HTML template. */
  template: TemplateNode[]
  /** Where each `<script>` block's content sits in the file. */
  scripts: Array<{ start: number; end: number; setup: boolean }>
  /** Set when the file could not be parsed. */
  error?: string
}

/** Parse a `.vue` file. A template in another language (pug) is skipped. */
export function parseVue(source: string, file: string): ParsedFile {
  const { descriptor, errors } = parse(source, { filename: file, sourceMap: false, ignoreEmpty: false })
  const scripts = [descriptor.script, descriptor.scriptSetup]
    .filter((block) => block != null)
    .map((block) => ({ start: block.loc.start.offset, end: block.loc.end.offset, setup: block === descriptor.scriptSetup }))
  const template = descriptor.template
  if (errors.length && !template?.ast) return { template: [], scripts, error: String(errors[0]) }
  if (!template?.ast || (template.lang && template.lang !== 'html')) return { template: [], scripts }
  return { template: template.ast.children as unknown as TemplateNode[], scripts }
}

/** Every element of a template, parents before children. */
export function* elements(nodes: TemplateNode[]): Generator<ElementNode> {
  for (const node of nodes) {
    if (node.type !== 1) continue
    yield node
    yield* elements(node.children)
  }
}

export const camelize = (name: string) => name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())
export const hyphenate = (name: string) => name.replace(/\B([A-Z])/g, '-$1').toLowerCase()
export const pascalize = (name: string) => camelize(name).replace(/^\w/, (c) => c.toUpperCase())

/** The antd tag an element names, in kebab-case (`<ATag>` and `<a-tag>` are both `a-tag`), or null. */
export function antdTag(tag: string): string | null {
  if (tag.startsWith('a-')) return tag
  return /^A[A-Z]/.test(tag) ? hyphenate(tag) : null
}

/** Attributes every element takes: they are not component props, so they pass through unchanged. */
export const isUniversalAttribute = (name: string) =>
  ['class', 'style', 'id', 'key', 'ref', 'role', 'tabindex', 'is'].includes(name) || name.startsWith('data-') || name.startsWith('aria-')

/** DOM events that reach the root element of any component as a native listener. */
export const NATIVE_EVENTS = new Set([
  'click', 'dblclick', 'contextmenu', 'mousedown', 'mouseup', 'mouseenter', 'mouseleave', 'mouseover', 'mouseout', 'mousemove',
  'keydown', 'keyup', 'keypress', 'focus', 'blur', 'focusin', 'focusout', 'touchstart', 'touchend',
])

const isSlotTemplate = (node: TemplateNode): node is ElementNode => node.type === 1 && node.tag === 'template' && node.props.some((p) => p.type === 7 && p.name === 'slot')

/** Child `<template #name>` elements of a component. */
export const slotTemplates = (element: ElementNode) => element.children.filter(isSlotTemplate)

/** True when the element has content of its own for the default slot (anything but slot templates, comments and blank text). */
export const hasDefaultContent = (element: ElementNode) =>
  element.children.some((child) => {
    if (isSlotTemplate(child) || child.type === 3) return false
    return child.type !== 2 || String(child.content ?? '').trim() !== ''
  })

export const slotDirective = (element: ElementNode) => element.props.find((p): p is DirectiveNode => p.type === 7 && p.name === 'slot')
