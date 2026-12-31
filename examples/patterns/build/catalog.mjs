// `patterns.json` of the build: what a gallery needs to list the patterns and to open their previews.
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { frontMatter, TESTED_WITH } from '../../../agent-skills/shared/scripts/patterns.mjs'
import { textOf } from '../../../agent-skills/shared/scripts/paths.mjs'

const patterns = fileURLToPath(new URL('../../../agent-skills/shared/patterns', import.meta.url))
const pages = fileURLToPath(new URL('../public-blade', import.meta.url))
const STATIC = JSON.parse(textOf(fileURLToPath(new URL('./static-blade.json', import.meta.url))))
export const GROUPS = ['Navigation', 'Data management', 'Forms', 'User interaction', 'Dashboard', 'Account']

/**
 * Addresses are relative to the base of the build, `files` to `agent-skills/shared/patterns`. `live: false` is a preview without
 * behaviour: the server-rendered page only.
 */
export function catalog() {
  return {
    version: TESTED_WITH,
    groups: GROUPS,
    source: 'agent-skills/shared/patterns',
    patterns: readdirSync(patterns, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort().map((id) => {
      const { fields } = frontMatter(textOf(join(patterns, id, 'pattern.md')))
      if (!GROUPS.includes(fields.group)) throw new Error(`${id}: the group of pattern.md is not one of ${GROUPS.join(', ')}`)
      const adapters = {}
      for (const adapter of ['vue', 'react', 'blade']) {
        if (!fields[adapter]) continue
        const blade = adapter === 'blade'
        if (blade && !existsSync(join(pages, `${id}.html`))) throw new Error(`${id}: no rendered Blade page public-blade/${id}.html`)
        adapters[adapter] = {
          live: !(blade && STATIC.includes(id)),
          preview: blade ? `public-blade/${id}.html` : `${adapter}.html?pattern=${id}`,
          files: readdirSync(join(patterns, id, adapter)).sort().map((file) => `${id}/${adapter}/${file}`),
        }
      }
      return { id, title: fields.title, summary: fields.summary, group: fields.group, textOnly: !Object.keys(adapters).length, adapters }
    }),
  }
}
