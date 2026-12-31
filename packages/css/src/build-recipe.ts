import { readFileSync } from 'node:fs'
import path from 'node:path'
import { compile } from '@tailwindcss/node'
import { transform } from 'lightningcss'
import postcss, { type AtRule, type ChildNode, type Declaration, type Root, type Rule } from 'postcss'
import { recipeStyle, type Recipe, type RecipePart, type RecipeStyle } from '@ispa-tech/element-core'

const base = path.resolve(import.meta.dirname, '..')
// The dark variant makes `dark:` follow the switch of the tokens and not the setting of the device.
const IMPORTS = '@import "tailwindcss/theme" layer(theme);\n@import "@ispa-tech/element-tokens";\n@import "@ispa-tech/element-tokens/dark-variant.css";\n'

// The browsers Tailwind 4 supports. Nested rules are written out flat for them.
const targets = { chrome: 111 << 16, firefox: 128 << 16, safari: (16 << 16) | (4 << 8) }

// What the browser or a host theme puts on bare elements, taken off again before the utilities of the part. A page that loads only the
// compiled files has no reset, and no focus rule of the tokens either.
const TEXT = 'border: 0; padding: 0; background: transparent; font: inherit; letter-spacing: inherit; text-transform: inherit; color: inherit;'
const CONTROL = `appearance: none; ${TEXT} border-radius: 0; box-shadow: none; min-width: 0; min-height: 0;`
const RESET: Record<NonNullable<RecipePart['reset']>, string> = {
  button: CONTROL,
  input: `${CONTROL} height: auto; max-width: none; opacity: 1;`,
  text: TEXT,
  table: `${TEXT} border-collapse: collapse; border-spacing: 0; max-width: none; table-layout: auto;`,
  cell: `${TEXT} vertical-align: inherit; text-align: start;`,
}
const FOCUS = '&:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }'
const FOCUSABLE = new Set(['button'])

/** Colours, curves and durations that the tokens define stay variables, because dark mode and the motion preset change them. */
const LIVE = /^--(?:color|ease|transition-duration)-/
const declaredTokens = new Set<string>()
postcss.parse(readFileSync(new URL(import.meta.resolve('@ispa-tech/element-tokens')), 'utf8')).walkDecls(/^--/, (d) => void declaredTokens.add(d.prop))
const isLive = (name: string) => LIVE.test(name) && declaredTokens.has(name)

async function tailwind(css: string): Promise<Root> {
  const compiler = await compile(IMPORTS + css, { base, onDependency() {} })
  return postcss.parse(compiler.build([]))
}

/** Replace every `var(--name, fallback)` in a value; `pick` gives the replacement, or null to keep the variable. */
function replaceVars(value: string, pick: (name: string, fallback: string | undefined) => string | null): string {
  let out = ''
  let i = 0
  while (i < value.length) {
    const at = value.indexOf('var(', i)
    if (at === -1) return out + value.slice(i)
    let depth = 1
    let end = at + 4
    let comma = -1
    for (; depth > 0 && end < value.length; end++) {
      if (value[end] === '(') depth++
      else if (value[end] === ')') depth--
      else if (value[end] === ',' && depth === 1 && comma === -1) comma = end
    }
    const name = value.slice(at + 4, comma === -1 ? end - 1 : comma).trim()
    const fallback = comma === -1 ? undefined : value.slice(comma + 1, end - 1).trim()
    const picked = pick(name, fallback)
    const kept = fallback === undefined ? `var(${name})` : `var(${name}, ${replaceVars(fallback, pick)})`
    out += value.slice(i, at) + (picked === null ? kept : replaceVars(picked, pick))
    i = end
  }
  return out
}

// 33554400px is what browsers make of an infinite radius; another large number draws slightly different edges.
const toPx = (value: string) =>
  value.replaceAll('calc(infinity * 1px)', '33554400px').replace(/(-?[\d.]+)rem\b/g, (_, n: string) => `${Math.round(Number(n) * 16 * 1000) / 1000}px`)

/** The utilities of a recipe that cannot become a rule on a BEM class of its own: they look at another element. */
function refuse(recipe: Recipe, utilities: string): void {
  for (const utility of utilities.split(/\s+/)) {
    if (/(?:^|:)\[[^\]]*&/.test(utility) || /(?:^|:)(?:group|peer|in)(?:-|\/|$)/.test(utility))
      throw new Error(`${recipe.block}: "${utility}" depends on another element, so it cannot be compiled to a BEM class`)
  }
}

/** `[:where(&)]:x` is a look that any class of the page may change: its rule has no specificity, so it loses whichever file loads last. */
const SOFT = '[:where(&)]:'

/** The recipe as rules with `@apply`, from the general to the specific: block, parts, variants, flags, states. */
function source(recipe: Recipe): string {
  const rules: string[] = []
  const rule = (selector: string, all: string, before = '', after = '') => {
    const soft = all.split(/\s+/).filter((utility) => utility.startsWith(SOFT))
    if (soft.length) rule(`:where(${selector})`, soft.map((utility) => utility.slice(SOFT.length)).join(' '))
    const utilities = all.split(/\s+/).filter((utility) => !soft.includes(utility)).join(' ')
    if (soft.length && !utilities) return
    refuse(recipe, utilities)
    // Tailwind turns a rule with only a query in it inside out, and it would no longer start with our class: a declaration prevents that.
    rules.push(`${selector} { --tw-keep: 1; ${before} ${utilities.trim() ? `@apply ${utilities};` : ''} ${after} }`)
  }
  const block = `.${recipe.block}`
  rule(block, recipe.root, `box-sizing: border-box; ${recipe.reset ? RESET[recipe.reset] : ''}`, recipe.reset && FOCUSABLE.has(recipe.reset) ? FOCUS : '')
  for (const [name, part] of Object.entries(recipe.parts)) {
    const { reset } = part
    rule(`${block}__${name}`, part.base, `box-sizing: border-box; ${reset ? `margin: 0; ${RESET[reset]}` : 'line-height: inherit;'}`, reset && FOCUSABLE.has(reset) ? FOCUS : '')
  }
  // A modifier sits on the part it changes, so a component of the same kind inside this one keeps its own look.
  const names = new Set<string>()
  const modifier = (name: string, style: RecipeStyle) => {
    if (names.has(name)) throw new Error(`${recipe.block}: two variants or flags are called "${name}", and both would be the class --${name}`)
    names.add(name)
    const { root, parts } = recipeStyle(style)
    if (root) rule(`${block}--${name}`, root)
    for (const [part, utilities] of Object.entries(parts ?? {})) rule(`${block}__${part}--${name}`, utilities)
  }
  for (const values of Object.values(recipe.variants)) for (const [value, style] of Object.entries(values)) modifier(value, style)
  for (const [name, flag] of Object.entries(recipe.flags ?? {})) modifier(name, flag)
  for (const { parent, part, apply, flag, deep } of recipe.nested ?? []) rule(`${block}${flag ? `--${flag}` : ''}${parent} ${deep ? '' : '> '}${block}__${part}`, apply)
  // Last, so a state wins over the look and over its hover, which have the same specificity.
  for (const { selector, part, styles } of recipe.states ?? [])
    for (const [name, utilities] of Object.entries(styles)) rule(`${block}${part ? `__${part}` : ''}${name ? `--${name}` : ''}${selector}`, utilities)
  return rules.join('\n')
}

/** The declarations around `decl` that act on the same element: its rule, and the rules it is nested in up to a pseudo-element. */
function localValue(decl: Declaration, name: string): string | undefined {
  for (let node = decl.parent; node && node.type !== 'root'; node = node.parent as typeof node) {
    const found = node.nodes?.findLast((n): n is Declaration => n.type === 'decl' && n.prop === name)
    if (found) return found.value
    if (node.type === 'rule' && (node as Rule).selector.includes('::')) return undefined
  }
  return undefined
}

const isBlock = (node: ChildNode): node is Rule | AtRule => node.type === 'rule' || (node.type === 'atrule' && node.nodes !== undefined)
const condition = (node: Rule | AtRule) => (node.type === 'rule' ? node.selector : `@${node.name} ${node.params}`)

/**
 * Tailwind writes one nested block for each utility: blocks with the same condition become one, so that their variables are together. A variant
 * that asks several containers repeats them in turn, so the same query is looked for among the queries before it too.
 */
function mergeBlocks(parent: Rule | AtRule): void {
  const query = (node: ChildNode | undefined) => node?.type === 'atrule' && node.name === 'container'
  for (const node of [...(parent.nodes ?? [])]) {
    let before = node.prev()
    if (query(node)) while (before && query(before) && condition(before as AtRule) !== condition(node as AtRule)) before = before.prev()
    if (isBlock(node) && before && isBlock(before) && condition(before) === condition(node)) {
      before.append(...node.nodes!)
      node.remove()
    }
  }
  for (const node of parent.nodes ?? []) if (isBlock(node)) mergeBlocks(node)
}

/**
 * `inset-ring hover:inset-ring-primary`: on hover only a variable changes, and the ring reads it. Without the variables the ring has to be
 * written again in the hover block.
 */
function repeatDependents(block: Rule | AtRule, outer: Declaration[]): void {
  const decls = (block.nodes ?? []).filter((node): node is Declaration => node.type === 'decl')
  const set = new Set(decls.filter((d) => d.prop.startsWith('--tw-')).map((d) => d.prop))
  const pseudoElement = block.type === 'rule' && block.selector.includes('::')
  if (set.size && !pseudoElement) {
    const reads = (value: string, seen = new Set<string>()): boolean =>
      [...value.matchAll(/var\((--tw-[\w-]+)/g)].some(([, name]) => {
        if (set.has(name!)) return true
        if (seen.has(name!)) return false
        seen.add(name!)
        const source = outer.findLast((d) => d.prop === name)
        return source !== undefined && reads(source.value, seen)
      })
    const last = new Map(outer.filter((d) => !d.prop.startsWith('--tw-')).map((d) => [d.prop, d]))
    for (const [prop, decl] of last) if (!decls.some((d) => d.prop === prop) && reads(decl.value)) block.append(decl.clone())
  }
  const inner = [...(pseudoElement ? [] : outer), ...(block.nodes ?? []).filter((node): node is Declaration => node.type === 'decl')]
  for (const node of block.nodes ?? []) if (isBlock(node)) repeatDependents(node, inner)
}

/** The part a rule draws (empty for the block), from its last class: rules of different parts never meet on one element. */
function partOf(node: Declaration): string {
  let top: ChildNode | Declaration = node
  while (top.parent && top.parent.type !== 'root') top = top.parent as ChildNode
  // What stands in brackets is a condition, not the element that the rule draws.
  const selector = top.type === 'rule' ? top.selector.replace(/\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, '') : ''
  return selector.match(/__([\w-]+?)(?:--[\w-]+)?(?![\w-])[^\s.]*$/)?.[1] ?? ''
}

/** One component as plain CSS: BEM selectors only, sizes in px, colours as the variables of the tokens. */
export async function buildRecipeCss(recipe: Recipe): Promise<string> {
  const root = await tailwind(source(recipe))
  const theme = new Map<string, string>()
  const initial = new Map<string, string>()
  root.walkAtRules('layer', (layer) => {
    if (layer.params === 'theme') layer.walkDecls(/^--/, (d) => void theme.set(d.prop, d.value))
  })
  root.walkAtRules('property', (property) => property.walkDecls('initial-value', (d) => void initial.set(property.params, d.value)))
  // Only the component's own rules are kept: no reset, no :root, no @layer, no @property.
  const keyframes = root.nodes.filter((node): node is AtRule => node.type === 'atrule' && node.name === 'keyframes')
  const own = (node: ChildNode) => node.type === 'rule' && /^(?::where\()?\./.test(node.selector) && node.selector.replace(':where(', '').startsWith(`.${recipe.block}`)
  for (const node of [...root.nodes]) if (!own(node)) node.remove()

  for (const node of root.nodes) {
    if (!isBlock(node)) continue
    mergeBlocks(node)
    repeatDependents(node, [])
  }

  const setBy = new Set<string>()
  const moving = new Set<string>()
  const used = new Set<AtRule>()
  root.walkDecls(/^--tw-/, (d) => void setBy.add(`${partOf(d)} ${d.prop}`))
  root.walkDecls((decl) => {
    if (decl.prop.startsWith('--tw-')) return
    // Tailwind also names its own variables as things to animate; they do not exist here.
    if (decl.prop === 'transition-property') decl.value = decl.value.split(/,\s*/).filter((name) => !name.startsWith('--tw-')).join(', ')
    const resolve = (name: string, fallback: string | undefined): string | null => {
      if (name.startsWith('--tw-')) {
        const local = localValue(decl, name)
        if (local !== undefined) return local
        // A value that another rule of the component sets would be lost here, so it is an error and not a silent difference.
        if (setBy.has(`${partOf(decl)} ${name}`)) throw new Error(`${recipe.block}: ${decl.prop} needs ${name}, which another class sets`)
        return initial.get(name) ?? fallback ?? ''
      }
      if (isLive(name)) return null
      return theme.get(name) ?? null
    }
    decl.value = toPx(replaceVars(decl.value, resolve))
    // Rounded up: 1.33333 times 24px is a hair under 32px, and the browser would cut that to 31.98px.
    if (decl.prop === 'line-height') decl.value = decl.value.replace(/^calc\(([\d.]+) \/ ([\d.]+)\)$/, (_, a: string, b: string) => String(Math.ceil((Number(a) / Number(b)) * 1e5) / 1e5))
    if (/^(?:animation|transition)/.test(decl.prop)) {
      let rule = decl.parent as ChildNode
      while (rule.parent!.type !== 'root') rule = rule.parent as ChildNode
      moving.add((rule as Rule).selector)
    }
    if (decl.prop === 'animation' || decl.prop === 'animation-name')
      for (const frames of keyframes) {
        const renamed = decl.value.replace(new RegExp(`(^|[\\s,])${frames.params}(?=[\\s,]|$)`, 'g'), `$1ispa-${frames.params}`)
        if (renamed !== decl.value) used.add(frames)
        decl.value = renamed
      }
  })
  // A size in a query is compared with the page's root font size, which is not ours.
  root.walkAtRules(/^(?:media|container)$/, (query) => void (query.params = toPx(query.params)))
  root.walkDecls(/^--tw-/, (d) => void d.remove())
  root.walkRules((rule) => void (rule.nodes.length === 0 && rule.remove()))

  // The keyframes the component uses come along, under a name of our own: `fade-in` of a host page is another one.
  for (const frames of used) {
    const copy = frames.clone({ params: `ispa-${frames.params}` })
    copy.walkDecls((d) => void (d.value = toPx(replaceVars(d.value, (name) => (isLive(name) ? null : (theme.get(name) ?? null))))))
    root.append(copy)
  }
  // The rule of the tokens for people who asked for less motion is global, so it is not on this page: the same for what moves here.
  if (moving.size)
    root.append(
      postcss.parse(
        `@media (prefers-reduced-motion: reduce) { ${[...moving].join(', ')} { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; } }`,
      ).nodes,
    )

  // The margin around a block is the page's, and any class of the page may set it. In the layer of Tailwind's own reset even a utility
  // wins over this rule, which is only for the margin a browser gives a bare button. It is a layer inside `base`, not `base` itself:
  // Tailwind 3 takes `@layer base` for its own directive and refuses to build a file that has it without `@tailwind base`.
  if (recipe.reset) root.append(postcss.parse(`@layer base.ispa { .${recipe.block} { margin: 0; } }`).nodes)

  return print(root.toString(), recipe.block)
}

/**
 * The token variables without Tailwind: light, dark and motion values. The selectors have no specificity (`:where`), so a page or a
 * theme that sets one of the variables on `:root` wins, whichever file loads last. That lets several widgets on one page each bring
 * this file along.
 */
export async function buildTokensCss(): Promise<string> {
  const root = await tailwind('')
  const light: Declaration[] = []
  root.walkAtRules('layer', (layer) => {
    if (layer.params === 'theme') layer.walkDecls((d) => void (isLive(d.prop) && light.push(d.clone())))
  })
  for (const node of [...root.nodes]) if (node.type !== 'rule') node.remove()
  root.prepend(postcss.rule({ selector: ':root', nodes: light }))
  root.each((rule) => {
    if (rule.type === 'rule') rule.selector = `:where(${rule.selector})`
  })
  return print(root.toString(), 'tokens')
}

/**
 * The rules of one container query stand together at the end, each query where it came first. Without it a table would repeat every query for
 * every part. `@supports` stays where it is: a rule after it, such as the one for reduced motion, may have to win over it.
 */
function gatherQueries(css: string): string {
  const root = postcss.parse(css)
  const gather = (parent: Root | AtRule): void => {
    const first = new Map<string, AtRule>()
    for (const node of [...(parent.nodes ?? [])]) {
      if (node.type !== 'atrule' || node.name !== 'container') continue
      const same = first.get(condition(node))
      if (same) same.append(...node.nodes!)
      else first.set(condition(node), node.clone())
      node.remove()
    }
    for (const node of first.values()) {
      gather(node)
      // Utilities of one pseudo-element each bring its `content`.
      node.walkRules((rule) => {
        const seen = new Set<string>()
        for (const decl of [...rule.nodes].reverse()) if (seen.has(String(decl))) decl.remove()
          else seen.add(String(decl))
      })
      parent.append(node)
    }
  }
  gather(root)
  return root.toString()
}

function print(css: string, name: string): string {
  const pass = (code: string, minify: boolean) => transform({ filename: `${name}.css`, code: Buffer.from(code), minify, targets }).code.toString()
  // Minifying folds the calculations and the nesting; the second pass lays the result out to be read.
  return `/* iSPA Element. MIT License. Generated from the component's recipe; do not edit. */\n${pass(gatherQueries(pass(css, true)), false).trim()}\n`
}
