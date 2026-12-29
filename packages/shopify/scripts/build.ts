// Builds dist/element, a theme app extension that is ready to stand in the `extensions` folder of a Shopify app. Shopify loads the stylesheet
// and the script that a block names, once for a page. So each block has a stylesheet with its own components, and a script only if it needs one.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { transform } from 'lightningcss'
import postcss from 'postcss'
import { build } from 'vite'
import { buildRecipeCss } from '../../css/src/build-recipe.ts'
import { storeRecipe } from '../src/store.ts'

const here = path.resolve(import.meta.dirname, '..')
const src = path.join(here, 'src')
export const extension = path.join(here, 'dist/element')
export const blocks = readdirSync(path.join(src, 'blocks')).map((file) => path.basename(file, '.liquid')).sort()

const css = path.dirname(fileURLToPath(import.meta.resolve('@ispa-tech/element-css/tokens.css')))
const html = path.join(here, '../html/src')
const components = new Set(readdirSync(css).map((file) => path.basename(file, '.css')).filter((name) => name !== 'all' && name !== 'tokens'))
// The browsers of the plain HTML package.
const targets = { chrome: 114 << 16, firefox: 128 << 16, safari: 17 << 16 }

/** The Liquid of a block, with the snippets it renders, and without what is not on the page. */
function liquidOf(file: string): string {
  const liquid = readFileSync(path.join(src, file), 'utf8').replace(/\{%-? (doc|comment|schema) -?%\}[\s\S]*?\{%-? end\1 -?%\}/g, '')
  return [liquid, ...[...liquid.matchAll(/\brender '([\w-]+)'/g)].map(([, name]) => liquidOf(`snippets/${name}.liquid`))].join('\n')
}

/** The components in a block: their names stand in its classes and tags. */
export function componentsOf(block: string): string[] {
  const names = new Set([...liquidOf(`blocks/${block}.liquid`).matchAll(/(?<=[\s"'<])ispa-([a-z]+(?:-[a-z]+)*)/g)].map(([, name]) => name!))
  names.delete('store')
  const unknown = [...names].filter((name) => !components.has(name) && !existsSync(path.join(html, `${name}.ts`)))
  if (unknown.length) throw new Error(`${block}: no component is called ${unknown.join(', ')}`)
  return [...names].sort()
}

/**
 * The tokens on the element around a block and not on `:root`. A theme has variables of the same names, such as `--color-primary` and
 * `--color-border`: it must not change the blocks, and they must not change the theme.
 */
const tokens = postcss.parse(readFileSync(path.join(css, 'tokens.css'), 'utf8'))
tokens.walkRules((rule) => {
  if (rule.selector.includes('data-motion')) rule.remove()
  else rule.selector = rule.selector.includes('dark') ? ':where(.ispa-store[data-theme="dark"])' : ':where(.ispa-store)'
})
const base = postcss.parse(readFileSync(path.join(html, 'element.css'), 'utf8'))
const store = await buildRecipeCss(storeRecipe)

function stylesheet(names: string[]): string {
  // Of the rules for plain HTML, those that name nothing or one of the components.
  const own = base.clone()
  own.walkRules((rule) => {
    const named = [...rule.selector.matchAll(/ispa-([a-z]+(?:-[a-z]+)*)/g)].map(([, name]) => name!)
    if (named.length && !named.some((name) => names.includes(name))) rule.remove()
  })
  // The rules for plain HTML change those of a component, and the places in the block stand on components, too.
  const look = [...names.filter((name) => components.has(name)).map((name) => readFileSync(path.join(css, `${name}.css`), 'utf8')), own.toString(), store].join('\n')
  const values = tokens.clone()
  const used = (name: string, seen = new Set<string>()): boolean => {
    if (seen.has(name)) return false
    seen.add(name)
    if (look.includes(`var(${name})`) || look.includes(`var(${name},`)) return true
    let read = false
    values.walkDecls((d) => void (read ||= d.value.includes(`var(${name})`) && used(d.prop, seen)))
    return read
  }
  values.walkDecls(/^--(?!lightningcss)/, (d) => void (used(d.prop) || d.remove()))
  const { code } = transform({ filename: 'block.css', code: Buffer.from(`${values}\n${look}`), minify: true, targets })
  return `/* iSPA Element. MIT License. */\n${code}\n`
}

export async function buildExtension(): Promise<void> {
  rmSync(extension, { recursive: true, force: true })
  mkdirSync(path.join(extension, 'assets'), { recursive: true })
  for (const part of ['blocks', 'snippets', 'locales', 'shopify.extension.toml']) cpSync(path.join(src, part), path.join(extension, part), { recursive: true })
  for (const block of blocks) writeFileSync(path.join(extension, 'assets', `${block}.css`), stylesheet(componentsOf(block)))
  // `<block>.ts`, and `<block>-….ts` for a part that the first one loads later. The others are shared between them.
  for (const file of readdirSync(path.join(src, 'scripts')).filter((name) => blocks.some((block) => name === `${block}.ts` || name.startsWith(`${block}-`)))) {
    await build({
      configFile: false,
      logLevel: 'warn',
      build: {
        lib: { entry: path.join(src, 'scripts', file), formats: ['iife'], name: 'ispa', fileName: () => file.replace('.ts', '.js') },
        outDir: path.join(extension, 'assets'),
        emptyOutDir: false,
        target: ['chrome114', 'firefox128', 'safari17'],
      },
    })
  }
}

if (import.meta.main) await buildExtension()
