// What the scripts of plain HTML and of Alpine raise and read, for the adapters whose events are DOM events.
// The syntax tree is followed: a name that a helper takes as a parameter comes from the calls of that helper. A name that cannot be
// followed is reported in `open`, so an entry never looks complete when it is not.
import type * as TS from 'typescript'
import { abs, read } from './workspace.ts'

export type Raised = { calls: Set<string>; via: Set<string> }
export type DomFacts = {
  events: Map<string, Raised>
  /** The attributes that a custom element reads on itself. */
  attributes: Set<string>
  /** The places whose name was not followed, as written. */
  open: { events: string[]; attributes: string[] }
}
type Callable = TS.FunctionDeclaration | TS.FunctionExpression | TS.ArrowFunction | TS.MethodDeclaration
/** A string an expression can be, and the call that handed it over when it came through a parameter. */
type Text = { text: string; by?: TS.Node }

const oneLine = (text: string) => text.replace(/(^|\s)\/\/.*$/gm, '$1').replace(/\s+/g, ' ').trim()
const OVER_LIST = /^(forEach|map|filter|some|every|find|flatMap)$/

/**
 * `files` are the scripts of the component, `functions` single functions of a shared script (the listeners of the document). `view` is the
 * Blade view that starts the script: it says which methods it calls and which options it sets, so an event of a shared script is given only
 * to the component that can raise it.
 */
export function readDom(ts: typeof TS, built: TS.Program, start: { files: string[]; functions?: Callable[]; view?: string }): DomFacts {
  const checker = built.getTypeChecker()
  const { view } = start
  const callable = (node: TS.Node | undefined): node is Callable => Boolean(node) && (ts.isFunctionDeclaration(node!) || ts.isFunctionExpression(node!) || ts.isArrowFunction(node!) || ts.isMethodDeclaration(node!))
  const each = (node: TS.Node, visit: (node: TS.Node) => boolean | void) => {
    if (visit(node) !== false) node.forEachChild((child) => each(child, visit))
  }
  const symbolOf = (node: TS.Node) => {
    const symbol = checker.getSymbolAtLocation(node)
    return symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
  }
  /** The function that a name stands for, when its body is in a script of the repository. */
  const bodyOf = (name: TS.Node): Callable | undefined => {
    const declaration = symbolOf(name)?.declarations?.[0]
    const found = declaration && ts.isVariableDeclaration(declaration) ? declaration.initializer : declaration
    return callable(found) && found.body && found.getSourceFile().fileName.startsWith(abs('packages/')) ? found : undefined
  }

  // The methods of the object that an `ispa…` function returns: one that the view does not call and no other method calls is never run.
  const methods = new Map<TS.Node, string>()
  const roots: TS.Node[] = start.files.map((file) => built.getSourceFile(abs(file))!)
  if (view !== undefined)
    for (const root of roots)
      root.forEachChild((statement) => {
        if (!ts.isFunctionDeclaration(statement) || !statement.name?.text.startsWith('ispa') || !statement.body) return
        for (const one of statement.body.statements)
          if (ts.isReturnStatement(one) && one.expression && ts.isObjectLiteralExpression(one.expression))
            for (const member of one.expression.properties) {
              const method = ts.isPropertyAssignment(member) ? member.initializer : member
              if (callable(method) && member.name) methods.set(method, member.name.getText())
            }
      })
  // Called with brackets, or named alone as a listener.
  const calledByView = (name: string) => new RegExp(`\\b${name}\\s*\\(|(?:x-on:|@)[\\w.:-]+(?:=["']|['"]\\s*=>\\s*["'])\\s*${name}\\s*["']`).test(view!)
  const live = new Set([...methods].filter(([, name]) => /^(init|destroy)$/.test(name) || calledByView(name)).map(([node]) => node))

  // Every part of the scripts that can run: the files, and the functions of other files that they call.
  const parts = new Set<TS.Node>([...roots, ...(start.functions ?? [])])
  const run = (visit: (node: TS.Node) => void) => {
    for (const part of parts) each(part, (node) => (methods.has(node) && !live.has(node) ? false : visit(node)))
  }
  for (let before = -1; before !== parts.size + live.size; ) {
    before = parts.size + live.size
    run((node) => {
      // Called here, or handed on to be called: `changed.forEach(announce)`.
      if (ts.isIdentifier(node) && ts.isCallExpression(node.parent)) {
        const body = bodyOf(node)
        if (body && !roots.includes(body.getSourceFile())) parts.add(body)
      }
      // `dialog.close()` is the browser's own method, not that of the component.
      if (ts.isPropertyAccessExpression(node) && !(symbolOf(node.name)?.declarations ?? []).some((one) => one.getSourceFile().hasNoDefaultLib || /\/typescript\/lib\//.test(one.getSourceFile().fileName)))
        for (const [method, name] of methods) if (name === node.name.text) live.add(method)
    })
  }

  /** The calls of a function in the parts that run, with the name by which a method is called. */
  const callsOf = (target: Callable): TS.CallExpression[] => {
    const out = new Set<TS.CallExpression>()
    const holder = target.parent
    const member = ts.isMethodDeclaration(target) || ts.isPropertyAssignment(holder) || ts.isPropertyDeclaration(holder) ? ((target.name ?? (holder as TS.PropertyAssignment).name) as TS.Node).getText() : undefined
    run((node) => {
      if (!ts.isCallExpression(node)) return
      if (ts.isPropertyAccessExpression(node.expression) ? member === node.expression.name.getText() : ts.isIdentifier(node.expression) && bodyOf(node.expression) === target) out.add(node)
    })
    return [...out]
  }

  /** The strings that an expression can be; `null` among them says that not all are known. */
  const textsOf = (node: TS.Expression, seen: TS.Node[] = []): (Text | null)[] => {
    if (seen.includes(node)) return []
    const inner = (one: TS.Expression) => textsOf(one, [...seen, node])
    if (ts.isStringLiteralLike(node)) return [{ text: node.text }]
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isNonNullExpression(node)) return inner(node.expression)
    if (ts.isConditionalExpression(node)) return [...inner(node.whenTrue), ...inner(node.whenFalse)]
    if (ts.isTemplateExpression(node))
      return node.templateSpans.reduce<(Text | null)[]>(
        (list, span) => list.flatMap((head) => inner(span.expression).map((tail) => head && tail && { text: head.text + tail.text + span.literal.text, by: tail.by ?? head.by })),
        [{ text: node.head.text }],
      )
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) {
      const given = inner(node.left)
      // An option that the view sets: the fallback is not used.
      return given.length && !given.includes(null) ? given : [...given, ...inner(node.right)]
    }
    if (ts.isPropertyAccessExpression(node) && view !== undefined) {
      const option = symbolOf(node.expression)?.declarations?.[0]
      if (option && ts.isParameter(option) && roots.includes(option.parent.parent)) return [...view.matchAll(new RegExp(`\\b${node.name.text}['"]?\\s*(?::|=>)\\s*['"]([^'"]+)['"]`, 'g'))].map((one) => ({ text: one[1]! }))
    }
    if (ts.isIdentifier(node)) {
      const declaration = symbolOf(node)?.declarations?.[0]
      if (declaration && ts.isVariableDeclaration(declaration)) {
        const loop = declaration.parent.parent
        if (ts.isForOfStatement(loop) && ts.isArrayLiteralExpression(loop.expression)) return loop.expression.elements.flatMap(inner)
        if (declaration.initializer) return inner(declaration.initializer)
      }
      if (declaration && ts.isParameter(declaration) && callable(declaration.parent)) {
        const owner = declaration.parent
        const list = owner.parent
        // `['a', 'b'].filter((name) => …)`
        if (ts.isCallExpression(list) && ts.isPropertyAccessExpression(list.expression) && OVER_LIST.test(list.expression.name.text) && ts.isArrayLiteralExpression(list.expression.expression)) return list.expression.expression.elements.flatMap(inner)
        const at = owner.parameters.filter((one) => one.name.getText() !== 'this').indexOf(declaration)
        const calls = callsOf(owner)
        const handed = calls.flatMap((call) => (call.arguments[at] ? inner(call.arguments[at]).map((one) => one && { text: one.text, by: one.by ?? call }) : [null]))
        const name = methods.get(owner)
        if (name && calledByView(name)) {
          const written = [...view!.matchAll(new RegExp(`\\b${name}\\s*\\(\\s*(?:['"]([^'"]+)['"])?`, 'g'))]
          if (at > 0 || written.some((one) => !one[1])) return [...handed, null]
          return [...handed, ...written.map((one) => ({ text: one[1]! }))]
        }
        if (handed.length) return handed
      }
    }
    return [null]
  }

  const facts: DomFacts = { events: new Map(), attributes: new Set(), open: { events: [], attributes: [] } }
  const add = (name: string, call: string, via?: string) => {
    const one = facts.events.get(name) ?? { calls: new Set(), via: new Set() }
    one.calls.add(call)
    if (via && via !== call) one.via.add(via)
    facts.events.set(name, one)
  }
  const isSelf = (node: TS.Expression): boolean => {
    if (node.kind === ts.SyntaxKind.ThisKeyword) return true
    const declaration = ts.isIdentifier(node) ? symbolOf(node)?.declarations?.[0] : undefined
    return Boolean(declaration && ts.isVariableDeclaration(declaration) && declaration.initializer?.kind === ts.SyntaxKind.ThisKeyword)
  }
  run((node) => {
    const called = ts.isNewExpression(node) || ts.isCallExpression(node) ? node.expression : undefined
    const [first] = (node as TS.NewExpression).arguments ?? []
    if (called && first && (ts.isNewExpression(node) ? /^(Custom)?Event$/.test(called.getText()) : ts.isPropertyAccessExpression(called) && called.name.text === '$dispatch')) {
      const text = oneLine(node.getText())
      for (const one of textsOf(first)) one ? add(one.text, one.by ? oneLine(one.by.getText()) : text, one.by && text) : facts.open.events.push(text)
    }
    if (called && first && ts.isCallExpression(node) && ts.isPropertyAccessExpression(called) && /^(get|has)Attribute$/.test(called.name.text) && isSelf(called.expression))
      for (const one of textsOf(first)) one ? facts.attributes.add(one.text) : facts.open.attributes.push(oneLine(node.getText()))
    if (ts.isPropertyDeclaration(node) && node.name.getText() === 'observedAttributes' && node.initializer && ts.isArrayLiteralExpression(node.initializer))
      for (const one of node.initializer.elements.flatMap((element) => textsOf(element))) one ? facts.attributes.add(one.text) : facts.open.attributes.push(oneLine(node.getText()))
  })

  // What the view itself raises. In a PHP string the quotes are escaped.
  const text = view?.replaceAll("\\'", "'") ?? ''
  for (const match of text.matchAll(/(\$dispatch|new (?:Custom)?Event)\(/g)) {
    const call = oneLine(bracketed(text, match.index + match[0].length - 1))
    const name = call.match(/^\(\s*'([^']+)'/)?.[1]
    if (name) add(name, `${match[1]}${call}`)
    else facts.open.events.push(`${match[1]}${call}`)
  }
  return facts
}

/** The text between a bracket and the one that closes it. */
export function bracketed(text: string, open: number): string {
  let depth = 0
  for (let i = open; i < text.length; i++) {
    if ('([{'.includes(text[i]!)) depth++
    else if (')]}'.includes(text[i]!) && --depth === 0) return text.slice(open, i + 1)
  }
  return text.slice(open)
}

export type Listener = { node: TS.FunctionDeclaration; blocks: Set<string>; does: string; source: string }
const CLICKS = 'packages/html/src/clicks.ts'

/** The listeners that the script of plain HTML puts on the document, with the components whose classes each looks for. */
export function documentListeners(ts: typeof TS, built: TS.Program): Listener[] {
  const tree = built.getSourceFile(abs(CLICKS))!
  const constants = new Map<string, string>()
  const functions = new Map<string, TS.FunctionDeclaration>()
  for (const one of tree.statements) {
    if (ts.isVariableStatement(one)) for (const item of one.declarationList.declarations) constants.set(item.name.getText(tree), item.initializer?.getText(tree) ?? '')
    if (ts.isFunctionDeclaration(one) && one.name) functions.set(one.name.text, one)
  }
  // Only those that the entry of the package puts on the document.
  const used = [...read('packages/html/src/index.ts').matchAll(/document\.addEventListener\('\w+', (\w+)/g)].map((one) => one[1]!)
  return [...functions].filter(([name]) => used.includes(name)).map(([, node]) => {
    const body = node.getText(tree)
    const text = [body, ...[...constants].filter(([name]) => new RegExp(`\\b${name}\\b`).test(body)).map(([, value]) => value)].join('\n')
    const comment = ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc).at(-1)?.comment
    return {
      node,
      blocks: new Set([...text.matchAll(/\.ispa-([a-z]+(?:-[a-z]+)*)/g)].map((one) => one[1]!)),
      does: typeof comment === 'string' ? comment.replace(/\s+/g, ' ').trim() : '',
      source: CLICKS,
    }
  })
}
