/**
 * The look of a component as data: Tailwind utilities for the block, its parts and its variants. Two readers use it. The Vue component
 * puts the utilities in its markup (`recipeClasses`), and `@ispa-tech/element-css` compiles them to plain CSS with BEM
 * class names, which the React component uses. A style is therefore written once.
 */
export interface RecipePart {
  base: string
  /** The native element the part is drawn on: the compiled CSS takes the browser's and the host theme's look of it off first. `text` is a heading or a paragraph. */
  reset?: 'button' | 'input' | 'text' | 'table' | 'cell'
}

/** A look that the element's own state brings, with no class for it: plain HTML then needs only the attribute. For the compiled CSS. */
export interface RecipeState {
  /** The state as a selector on the element, for example `:disabled`. */
  selector: string
  /** The part that has it; left out, the block. */
  part?: string
  /** The utilities for each modifier the element may have, or under an empty name for all of them. */
  styles: Record<string, string>
}

/** Utilities on the block (a plain string), or on the block and its parts. */
export type RecipeStyle = string | { root?: string; parts?: Record<string, string> }

/** A style that a part has only while its parent, the block, is in a state: the last child, or with a `data-state`. */
export interface RecipeNested {
  /** The state as a selector on the block, for example `:last-child`. */
  parent: string
  part: string
  /** The utility the part gets in that state. */
  apply: string
  /** The same as one class for the markup, `[<parent>>&]:<apply>`. Written out, because Tailwind finds classes as literal text. */
  utility: string
  /** Only when this flag is on. */
  flag?: string
  /** The part is further down than a child of the block. Only for a component that holds none of its own kind. */
  deep?: boolean
}

export interface Recipe {
  /** The BEM block, for example `ispa-badge`. */
  block: string
  /** Utilities on the block element. */
  root: string
  /** The native element the block is drawn on, as on a part. */
  reset?: RecipePart['reset']
  parts: Record<string, RecipePart>
  /** Variant name, then value, then its utilities. */
  variants: Record<string, Record<string, RecipeStyle>>
  /** The value of each variant when none or an unknown one is asked for. */
  defaults: Record<string, string>
  /** Modifiers that are on or off. */
  flags?: Record<string, RecipeStyle>
  nested?: RecipeNested[]
  states?: RecipeState[]
}

export const recipeStyle = (style: RecipeStyle) => (typeof style === 'string' ? { root: style } : style) as { root?: string; parts?: Record<string, string> }

/** The name when the variant has it, else the default one. The value can come from data, so `constructor` is not a name. */
export function recipeValue(recipe: Recipe, variant: string, asked: unknown): string {
  return typeof asked === 'string' && Object.hasOwn(recipe.variants[variant] ?? {}, asked) ? asked : recipe.defaults[variant]!
}

/** The utilities for one use of a component: a value for each variant (`false` for none at all), and `true` for each flag that is on. */
export function recipeClasses(recipe: Recipe, picked: Record<string, string | boolean | null | undefined> = {}): { root: string; parts: Record<string, string> } {
  const root = [recipe.root]
  const parts = Object.fromEntries(Object.entries(recipe.parts).map(([name, part]) => [name, [part.base]]))
  const add = (style: RecipeStyle) => {
    const { root: onBlock, parts: onParts } = recipeStyle(style)
    root.push(onBlock ?? '')
    for (const [part, classes] of Object.entries(onParts ?? {})) parts[part]?.push(classes)
  }
  for (const variant of Object.keys(recipe.variants)) if (picked[variant] !== false) add(recipe.variants[variant]![recipeValue(recipe, variant, picked[variant])]!)
  for (const [name, flag] of Object.entries(recipe.flags ?? {})) if (picked[name] === true) add(flag)
  for (const { part, utility, flag } of recipe.nested ?? []) if (!flag || picked[flag] === true) parts[part]?.push(utility)
  const join = (list: string[]) => list.filter(Boolean).join(' ')
  return { root: join(root), parts: Object.fromEntries(Object.entries(parts).map(([name, list]) => [name, join(list)])) }
}

/**
 * The same as `recipeClasses`, with the BEM class names of the compiled CSS in place of the utilities: `ispa-badge ispa-badge--lg` on the
 * block and `ispa-badge__dot ispa-badge__dot--lg` on a part that the modifier changes.
 */
export function bemClasses(recipe: Recipe, picked: Record<string, string | boolean | null | undefined> = {}): { root: string; parts: Record<string, string> } {
  const { block } = recipe
  const root = [block]
  const parts = Object.fromEntries(Object.keys(recipe.parts).map((name) => [name, [`${block}__${name}`]]))
  const add = (name: string, style: RecipeStyle) => {
    root.push(`${block}--${name}`)
    for (const part of Object.keys(recipeStyle(style).parts ?? {})) parts[part]?.push(`${block}__${part}--${name}`)
  }
  for (const variant of Object.keys(recipe.variants)) {
    if (picked[variant] === false) continue
    const value = recipeValue(recipe, variant, picked[variant])
    add(value, recipe.variants[variant]![value]!)
  }
  for (const [name, flag] of Object.entries(recipe.flags ?? {})) if (picked[name] === true) add(name, flag)
  return { root: root.join(' '), parts: Object.fromEntries(Object.entries(parts).map(([name, list]) => [name, list.join(' ')])) }
}
