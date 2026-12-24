// For the packages that write this markup from components (Astro, Svelte): two pieces of HTML in one spelling, to compare as text. The
// samples of apps/docs/src/html have passed the gate; a component that writes the same elements has too.
// @ts-ignore jsdom comes without types; the one value taken from it is a Document.
import { JSDOM } from 'jsdom'

const REFERENCES = ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'commandfor', 'popovertarget', 'list', 'form']
const VOID = new Set(['img', 'input', 'br', 'hr', 'path', 'circle', 'rect', 'line'])

/**
 * One line for each tag and each text, indented. Left out is what makes no difference: comments, scripts, white space between words, the order of
 * attributes and classes, how an id is spelled, an id that no other element names, `type="text"`, and the marks of the gate.
 */
export function normal(html: string): string {
  const { document } = new JSDOM(`<!doctype html><body>${html}`).window as { document: Document }
  const all = Array.from(document.body.querySelectorAll('*'))
  const named = new Set(all.flatMap((el) => REFERENCES.flatMap((name) => el.getAttribute(name)?.split(/\s+/) ?? [])))
  const ids = new Map(all.filter((el) => named.has(el.id)).map((el, i) => [el.id, `#${i + 1}`]))
  const lines: string[] = []

  function attribute(el: Element, name: string, value: string): string | null {
    if (name === 'data-gate-target' || (name === 'type' && value === 'text')) return null
    if (name === 'id' && !ids.has(value)) return null
    if (name === 'id' || REFERENCES.includes(name)) value = value.split(/\s+/).map((id) => ids.get(id) ?? id).join(' ')
    else if (name === 'class') value = [...el.classList].sort().join(' ')
    else if (name === 'style') value = value.split(';').map((rule) => rule.replace(/\s+/g, '')).filter(Boolean).sort().join(';')
    if (name === 'class' && !value) return null
    return value === '' || value === name ? name : `${name}="${value}"`
  }
  function write(node: Node, depth: number, exact: boolean) {
    const indent = '  '.repeat(depth)
    if (node.nodeType === 3) {
      const text = exact ? node.nodeValue! : node.nodeValue!.replace(/\s+/g, ' ').trim()
      if (text) lines.push(indent + text)
    } else if (node.nodeType === 1) {
      const el = node as Element
      const tag = el.tagName.toLowerCase()
      if (tag === 'script' || tag === 'style' || (tag === 'link' && el.getAttribute('rel') === 'stylesheet')) return
      const attributes = Array.from(el.attributes, ({ name, value }) => attribute(el, name, value)).filter((text) => text !== null).sort()
      lines.push(`${indent}<${[tag, ...attributes].join(' ')}>`)
      if (!VOID.has(tag)) for (const child of el.childNodes) write(child, depth + 1, exact || tag === 'textarea' || tag === 'pre')
    }
  }
  // Two texts with a comment of a framework between them are one text.
  const walker = document.createTreeWalker(document.body, 128)
  const comments: Node[] = []
  while (walker.nextNode()) comments.push(walker.currentNode)
  for (const comment of comments) comment.parentNode!.removeChild(comment)
  document.body.normalize()
  for (const child of document.body.childNodes) write(child, 0, false)
  return lines.join('\n')
}
