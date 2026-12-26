import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'
import manifest from '../package.json' with { type: 'json' }

const src = path.resolve(import.meta.dirname, '../src')
const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((file) => /\.(vue|ts)$/.test(file))
const optional: Record<string, { optional?: boolean }> = manifest.peerDependenciesMeta

// A bundler cannot resolve a static import of a package that is not installed: the build passes and the page stays empty.
// An optional peer is loaded with import() or as a type.
it('a static import names a package that comes with the install', () => {
  const installed = new Set([...Object.keys(manifest.dependencies), ...Object.keys(manifest.peerDependencies).filter((name) => !optional[name]?.optional)])
  const missing = files.flatMap((file) =>
    [...readFileSync(path.join(src, file), 'utf8').matchAll(/^\s*(?:import|export)\s(?!\s*type\s)(?:[^'";]*?\sfrom\s+)?['"]([^.'"][^'"]*)['"]/gm)]
      .map(([, id = '']) => id.split('/').slice(0, id.startsWith('@') ? 2 : 1).join('/'))
      .filter((name) => !installed.has(name))
      .map((name) => `${file}: ${name}`),
  )
  expect(missing).toEqual([])
})
