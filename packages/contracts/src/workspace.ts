// The files of the repository that the registry is built from. Each is read once in a run: a hundred components look in the same tests.
import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { DEFAULT_DIR } from './index.ts'

export const ROOT = path.resolve(DEFAULT_DIR, '../../..')
export const abs = (file: string) => path.join(ROOT, file)

const texts = new Map<string, string>()
export function read(file: string): string {
  const known = texts.get(file)
  if (known !== undefined) return known
  const text = readFileSync(abs(file), 'utf8')
  texts.set(file, text)
  return text
}

const found = new Map<string, string[]>()
export function find(pattern: string): string[] {
  const known = found.get(pattern) ?? globSync(pattern, { cwd: ROOT }).map((file) => file.split(path.sep).join('/')).sort()
  found.set(pattern, known)
  return known
}
