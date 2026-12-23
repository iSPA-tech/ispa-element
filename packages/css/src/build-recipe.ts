import { readFileSync } from 'node:fs'
import path from 'node:path'
import { compile } from '@tailwindcss/node'
import { transform } from 'lightningcss'
import postcss, { type ChildNode, type Declaration, type Root, type Rule } from 'postcss'
import { recipeStyle, type Recipe, type RecipeStyle } from '@ispa-tech/element-core'

const base = path.resolve(import.meta.dirname, '..')
const IMPORTS = '@import "tailwindcss/theme" layer(theme);\n@import "@ispa-tech/element-tokens";\n'

// The browsers Tailwind 4 supports. Nested rules are written out flat for them.
const targets = { chrome: 111 << 16, firefox: 128 << 16, safari: (16 << 16) | (4 << 8) }

// What a host theme or the browser puts on a <button>, taken off again. The focus outline is the one of the tokens, which a page that
// loads only the compiled files does not have.
const BUTTON_RESET =
  'appearance: none; margin: 0; border: 0; padding: 0; background: transparent; font: inherit; letter-spacing: inherit; text-transform: inherit; color: inherit; box-shadow: none; min-width: 0; min-height: 0;'
const BUTTON_FOCUS = '&:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }'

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

const toPx = (value: string) =>
  value.replaceAll('calc(infinity * 1px)', '9999px').replace(/(-?[\d.]+)rem\b/g, (_, n: string) => `${Math.round(Number(n) * 16 * 1000) / 1000}px`)

/** The utilities of a recipe that cannot become a rule on a BEM class of its own. */
function refuse(recipe: Recipe, utilities: string): void {
  const list = utilities.split(/\s+/)
  // The rule of the tokens for people who asked for less motion is global and missing here, so the part has to say it itself.
  if (list.some((utility) => utility.startsWith('transition')) && !list.includes('motion-reduce:transition-none'))
    throw new Error(`${recipe.block}: "${utilities}" has a transition and no motion-reduce:transition-none`)
  for (const utility of list) {
    // `[--name:value]` sets a variable of the element itself, which is plain CSS.
    if ((/\[/.test(utility) && !/^\[--[\w-]+:[\w.%-]+\]$/.test(utility)) || /(?:^|:)(?:group|peer)(?:-|\/|$)/.test(utility))
      throw new Error(`${recipe.block}: "${utility}" depends on another element or is an arbitrary value, so it cannot be compiled to a BEM class`)
  }
}

/** The recipe as rules with `@apply`, from the general to the specific: block, parts, variants, flags. */
function source(recipe: Recipe): string {
  const rules: string[] = []
  const rule = (selector: string, utilities: string, before = '', after = '') => {
    refuse(recipe, utilities)
    rules.push(`${selector} { ${before} ${utilities.trim() ? `@apply ${utilities};` : ''} ${after} }`)
  }
  const block = `.${recipe.block}`
  rule(block, recipe.root, 'box-sizing: border-box;')
  for (const [name, part] of Object.entries(recipe.parts)) {
    const button = part.reset === 'button'
    rule(`${block}__${name}`, part.base, `box-sizing: border-box; ${button ? BUTTON_RESET : ''}`, button ? BUTTON_FOCUS : '')
  }
  // `>`: a component of the same kind inside this one keeps its own look.
  const modifier = (name: string, style: RecipeStyle) => {
    const { root, parts } = recipeStyle(style)
    if (root) rule(`${block}--${name}`, root)
    for (const [part, utilities] of Object.entries(parts ?? {})) rule(`${block}--${name} > ${block}__${part}`, utilities)
  }
  for (const values of Object.values(recipe.variants)) for (const [value, style] of Object.entries(values)) modifier(value, style)
  for (const [name, flag] of Object.entries(recipe.flags ?? {})) modifier(name, flag)
  for (const { parent, part, apply, flag } of recipe.nested ?? []) rule(`${block}${flag ? `--${flag}` : ''}${parent} > ${block}__${part}`, apply)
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
  const own = (node: ChildNode) => node.type === 'rule' && node.selector.startsWith(`.${recipe.block}`)
  for (const node of [...root.nodes]) if (!own(node)) node.remove()

  const setBy = new Set<string>()
  root.walkDecls(/^--tw-/, (d) => void setBy.add(d.prop))
  root.walkDecls((decl) => {
    if (decl.prop.startsWith('--tw-')) return
    // The keyframes are global in the tokens and would be missing here.
    if (decl.prop.startsWith('animation')) throw new Error(`${recipe.block}: animations are not compiled yet (${decl.value})`)
    // Tailwind also names its own variables as things to animate; they do not exist here.
    if (decl.prop === 'transition-property') decl.value = decl.value.split(/,\s*/).filter((name) => !name.startsWith('--tw-')).join(', ')
    const resolve = (name: string, fallback: string | undefined): string | null => {
      if (name.startsWith('--tw-')) {
        const local = localValue(decl, name)
        if (local !== undefined) return local
        // A value that another rule of the component sets would be lost here, so it is an error and not a silent difference.
        if (setBy.has(name)) throw new Error(`${recipe.block}: ${decl.prop} needs ${name}, which another class sets`)
        return initial.get(name) ?? fallback ?? ''
      }
      if (isLive(name)) return null
      return theme.get(name) ?? null
    }
    decl.value = toPx(replaceVars(decl.value, resolve))
  })
  root.walkDecls(/^--tw-/, (d) => void d.remove())
  root.walkRules((rule) => void (rule.nodes.length === 0 && rule.remove()))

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

function print(css: string, name: string): string {
  const pass = (code: string, minify: boolean) => transform({ filename: `${name}.css`, code: Buffer.from(code), minify, targets }).code.toString()
  // Minifying folds the calculations and the nesting; the second pass lays the result out to be read.
  return `/* iSPA Element. MIT License. Generated from the component's recipe; do not edit. */\n${pass(pass(css, true), false).trim()}\n`
}
