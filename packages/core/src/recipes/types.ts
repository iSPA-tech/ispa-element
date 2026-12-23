/**
 * The look of a component as data: Tailwind utilities for the block, its parts and its variants. Two readers use it. The Vue component
 * puts the utilities in its markup (`recipeClasses`), and `@ispa-tech/element-css` compiles them to plain CSS with BEM
 * class names, which the React component uses. A style is therefore written once.
 */
export interface RecipePart {
  base: string
  /** The part is a native `<button>`: the compiled CSS takes the browser's and the host theme's button look off first. */
  reset?: 'button'
}

export interface Recipe {
  /** The BEM block, for example `ispa-badge`. */
  block: string
  /** Utilities on the block element. */
  root: string
  parts: Record<string, RecipePart>
  /** Variant name, then value, then the utilities on the block. */
  variants: Record<string, Record<string, string>>
  /** The value of each variant when none or an unknown one is asked for. */
  defaults: Record<string, string>
  /** Modifiers that are on or off. */
  flags?: Record<string, { root?: string; parts?: Record<string, string> }>
}

/** The name when the variant has it, else the default one. The value can come from data, so `constructor` is not a name. */
export function recipeValue(recipe: Recipe, variant: string, asked: unknown): string {
  return typeof asked === 'string' && Object.hasOwn(recipe.variants[variant] ?? {}, asked) ? asked : recipe.defaults[variant]!
}

/** The utilities for one use of a component: a value for each variant, and `true` for each flag that is on. */
export function recipeClasses(recipe: Recipe, picked: Record<string, string | boolean | null | undefined> = {}): { root: string; parts: Record<string, string> } {
  const root = [recipe.root]
  const parts = Object.fromEntries(Object.entries(recipe.parts).map(([name, part]) => [name, [part.base]]))
  for (const variant of Object.keys(recipe.variants)) root.push(recipe.variants[variant]![recipeValue(recipe, variant, picked[variant])]!)
  for (const [name, flag] of Object.entries(recipe.flags ?? {})) {
    if (picked[name] !== true) continue
    if (flag.root) root.push(flag.root)
    for (const [part, classes] of Object.entries(flag.parts ?? {})) parts[part]?.push(classes)
  }
  const join = (list: string[]) => list.filter(Boolean).join(' ')
  return { root: join(root), parts: Object.fromEntries(Object.entries(parts).map(([name, list]) => [name, join(list)])) }
}
