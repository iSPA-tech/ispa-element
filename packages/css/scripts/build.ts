import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import * as core from '@ispa-tech/element-core'
import type { Recipe } from '@ispa-tech/element-core'
import { buildRecipeCss, buildTokensCss } from '../src/build-recipe.ts'

const dist = path.resolve(import.meta.dirname, '../dist')
const idOf = (recipe: Recipe) => recipe.block.replace(/^ispa-/, '')
// `node scripts/build.ts avatar step` writes only those files and leaves the others in place.
const asked = process.argv.slice(2)
const recipes = Object.entries(core)
  .filter(([name]) => name.endsWith('Recipe'))
  .map(([, recipe]) => recipe as Recipe)
  .filter((recipe) => !asked.length || asked.includes(idOf(recipe)))
const unknown = asked.filter((id) => !recipes.some((recipe) => idOf(recipe) === id))
if (unknown.length) throw new Error(`no recipe for ${unknown.join(', ')}`)

if (!asked.length) rmSync(dist, { recursive: true, force: true })
mkdirSync(dist, { recursive: true })
if (!asked.length) writeFileSync(path.join(dist, 'tokens.css'), await buildTokensCss())
for (const recipe of recipes) writeFileSync(path.join(dist, `${idOf(recipe)}.css`), await buildRecipeCss(recipe))

// all.css: the tokens and every component, for a page that uses many of them.
const files = readdirSync(dist).filter((file) => !['tokens.css', 'all.css'].includes(file)).sort()
writeFileSync(path.join(dist, 'all.css'), ['tokens.css', ...files].map((file) => readFileSync(path.join(dist, file), 'utf8')).join('\n'))
