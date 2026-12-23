import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import * as core from '@ispa-tech/element-core'
import type { Recipe } from '@ispa-tech/element-core'
import { buildRecipeCss, buildTokensCss } from '../src/build-recipe.ts'

const dist = path.resolve(import.meta.dirname, '../dist')
const recipes = Object.entries(core).filter(([name]) => name.endsWith('Recipe')).map(([, recipe]) => recipe as Recipe)

rmSync(dist, { recursive: true, force: true })
mkdirSync(dist)
writeFileSync(path.join(dist, 'tokens.css'), await buildTokensCss())
for (const recipe of recipes) writeFileSync(path.join(dist, `${recipe.block.replace(/^ispa-/, '')}.css`), await buildRecipeCss(recipe))
