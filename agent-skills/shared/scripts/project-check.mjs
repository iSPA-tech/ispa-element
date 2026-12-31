// What a single file cannot show: whether the project loads the styles and scripts that the components need. A text search, so never an error.
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { textOf } from './paths.mjs'

const SKIP = new Set('node_modules vendor dist build out coverage storage bootstrap .git .next .nuxt .output .svelte-kit .astro .turbo .cache'.split(' '))
const LIMIT = 3000

/** The text of the project's own sources, or null when there are too many to say that something is not in them. */
function sources(root) {
  const texts = []
  let seen = 0
  const read = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) { if (!SKIP.has(entry.name) && !(entry.name === 'build' && dir.endsWith('public'))) read(path) }
      else if (/\.(css|scss|less|pcss|js|mjs|cjs|jsx|ts|mts|tsx|vue|svelte|astro|html|php)$/.test(entry.name)) {
        if (++seen > LIMIT) return
        if (statSync(path).size < 500_000) texts.push({ path, text: textOf(path).replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, ' ') })
      }
    }
  }
  read(root)
  return seen > LIMIT ? null : texts
}

/** Findings for one adapter: { level, text, id }. `used`: the components of the checked files, with their registry entries. */
export function projectFindings(adapter, used, proj) {
  const found = []
  const say = (text, id) => found.push({ level: 'WARN', text, id })
  for (const name of ['css', 'tokens', 'alpine']) {
    const dir = proj.npmDir(`@ispa-tech/element-${name}`)
    const own = proj.installed[adapter]
    const number = dir && JSON.parse(textOf(join(dir, 'package.json'))).version
    if (number && own?.version && number !== own.version && (name !== 'alpine' || adapter === 'blade'))
      say(`@ispa-tech/element-${name} is ${number} and ${own.name} is ${own.version}: install the same number of both`, 'version-mismatch')
  }
  if (!used.size || !['vue', 'react', 'html', 'blade'].includes(adapter)) return found
  const files = existsSync(proj.root) ? sources(proj.root) : null
  if (!files) return found
  const all = files.map((f) => f.text).join('\n')
  const css = files.filter((f) => /\.(css|scss|less|pcss|vue)$/.test(f.path)).map((f) => f.text).join('\n')
  const where = `in the ${files.length} source files under the project`
  const scanned = (name) => new RegExp(`@source[^;]*${name}|content[\\s\\S]{0,2000}${name}`).test(all) || new RegExp('@source[^;]*node_modules/@ispa-tech/?(?:["\'*{]|$)', 'm').test(css)

  if (adapter === 'vue' || adapter === 'blade') {
    const missing = [!/element-tokens/.test(all) && 'no import of @ispa-tech/element-tokens', !scanned(`element-${adapter}`) && `no @source line for element-${adapter}`].filter(Boolean)
    if (missing.length) say(`${missing.join(' and ')} was found ${where}: the components would have no styles`, `${adapter}-missing-styles`)
  }
  if (adapter === 'blade' && !/element-alpine/.test(files.filter((f) => !/\.(css|scss|less|pcss)$/.test(f.path)).map((f) => f.text).join('\n')))
    say(`the plugin @ispa-tech/element-alpine is not loaded ${where}: dialogs, menus and pickers would not work`, 'blade-missing-alpine')
  if (adapter === 'react') {
    if (!/element-css/.test(all)) say(`no stylesheet of @ispa-tech/element-css is imported ${where}`, 'react-missing-css')
    else if (!/element-css\/all\.css/.test(all)) {
      // The entry `/styled` brings the files of its components; `tokens.css` stays the page's.
      const absent = /element-react\/styled/.test(all) ? [] : [...used].flatMap(([name, entry]) => ((entry?.dependencies ?? []).some((x) => x.needs.includes(`${name}.css`)) && !all.includes(`element-css/${name}.css`) ? [`${name}.css`] : []))
      if (!/element-css\/tokens\.css/.test(all)) absent.unshift('tokens.css')
      if (absent.length) say(`not imported from @ispa-tech/element-css ${where}: ${absent.join(', ')}`, 'react-missing-css')
    }
  }
  if (adapter === 'html' && !/element\.iife\.js|element-html(?:\/dist)?(?:\/element(?:\.iife)?\.js)?['"]/.test(all))
    say(`the script of @ispa-tech/element-html is not loaded ${where}: tags such as <ispa-dialog> and <ispa-tabs> do nothing without it`, 'html-missing-script')
  if (adapter === 'vue' && used.has('chart') && !proj.declared.apexcharts && !proj.npmDir('apexcharts'))
    say('IChart needs the package apexcharts, which the project does not have', 'vue-chart-without-apexcharts')
  return found
}
