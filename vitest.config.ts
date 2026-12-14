import { existsSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

// Vitest 4+ replaces vitest.workspace.ts with test.projects in this file.
// Vitest fails when `projects` matches nothing, so the globs are only added
// once a workspace folder exists; passWithNoTests keeps the empty state green
// until the first package ships tests (Task 2).
const hasEntries = (dir: string) => existsSync(dir) && readdirSync(dir).some((n) => !n.startsWith('.'))
const projects = ['packages', 'apps'].filter(hasEntries).map((d) => `${d}/*`)

export default defineConfig({
  test: {
    passWithNoTests: true,
    ...(projects.length ? { projects } : {}),
  },
})
