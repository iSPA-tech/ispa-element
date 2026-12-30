// Reads the tags of a file with the compiler that the project itself has installed. Nothing is installed or written, and without one
// the caller falls back to its own text scanner. The tags come in the shape of that scanner: { tag, attrs, selfClosing, closing, line }.
import { createRequire } from 'node:module'
import { join } from 'node:path'

function load(root, name) {
  try {
    const require = createRequire(join(root, 'package.json'))
    const module = require(name)
    return { module, version: module.version ?? '' }
  } catch { return null }
}

function* vueTags(node) {
  for (const child of node.children ?? []) {
    if (child.type !== 1) { if (child.children) yield* vueTags(child); continue }
    const line = child.loc.start.line
    yield { tag: child.tag, line, selfClosing: Boolean(child.isSelfClosing), attrs: child.props.map((p) => {
      const at = p.loc.start.line
      return p.type === 6 ? { name: p.name, value: p.value?.content ?? null, expr: null, literal: Boolean(p.value), line: at }
        : { name: p.rawName, value: p.exp?.loc.source ?? null, expr: null, literal: false, line: at }
    }) }
    yield* vueTags(child)
    if (!child.isSelfClosing) yield { closing: true, tag: child.tag, line, attrs: [] }
  }
}

function* jsxTags(ts, source, node) {
  const line = (n) => source.getLineAndCharacterOfPosition(n.getStart(source)).line + 1
  const head = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null
  const children = []
  ts.forEachChild(node, (child) => void children.push(child))
  if (!head) { for (const child of children) yield* jsxTags(ts, source, child); return }
  const tag = head.tagName.getText(source)
  yield { tag, line: line(head), selfClosing: head === node, attrs: head.attributes.properties.map((p) => {
    if (!p.name) return { name: '{spread}', expr: p.getText(source).replace(/^\{|\}$/g, ''), value: null, line: line(p) }
    const value = p.initializer
    if (!value) return { name: p.name.getText(source), value: null, expr: null, literal: false, line: line(p) }
    return ts.isStringLiteral(value) ? { name: p.name.getText(source), value: value.text, expr: null, literal: true, line: line(p) }
      : { name: p.name.getText(source), value: null, expr: value.expression?.getText(source) ?? '', literal: false, line: line(p) }
  }) }
  if (head !== node) { for (const child of node.children) yield* jsxTags(ts, source, child); yield { closing: true, tag, line: line(node), attrs: [] } }
  // Tags inside an attribute (`footer={<IButton />}`) stand on their own.
  for (const p of head.attributes.properties) yield* jsxTags(ts, source, p)
}

/** { tags, by } from the project's compiler, or null when it has none, cannot use it, or the file does not parse. */
export function parsedTags(root, adapter, file, text) {
  try {
    if (adapter === 'vue' && file.endsWith('.vue')) {
      const found = load(root, 'vue/compiler-sfc') ?? load(root, '@vue/compiler-sfc')
      if (!found?.module.parse) return null
      const { descriptor, errors } = found.module.parse(text, { filename: file, sourceMap: false })
      if (errors.length) return null
      if (!descriptor.template) return { tags: [], by: `vue/compiler-sfc ${found.version}` }
      if (!descriptor.template.ast) return null
      return { tags: [...vueTags(descriptor.template.ast)], by: `vue/compiler-sfc ${found.version}` }
    }
    if (/\.[jt]sx$/.test(file)) {
      const found = load(root, 'typescript')
      const ts = found?.module
      if (!ts?.createSourceFile) return null
      const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
      if (source.parseDiagnostics?.length) return null
      return { tags: [...jsxTags(ts, source, source)], by: `typescript ${found.version}` }
    }
  } catch { /* a compiler with another API: the scanner reads the file */ }
  return null
}
