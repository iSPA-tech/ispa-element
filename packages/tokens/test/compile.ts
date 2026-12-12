import { compile } from '@tailwindcss/node'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const base = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** Compile CSS with Tailwind 4 and an explicit candidate list (same approach as the lucian-tailwind lab build). */
export async function compileWith(css: string, candidates: string[]): Promise<string> {
  const compiler = await compile(css, { base, onDependency() {} })
  return compiler.build(candidates)
}

export const TOKENS_IMPORT = '@import "./tokens.css";\n@tailwind utilities;\n'
