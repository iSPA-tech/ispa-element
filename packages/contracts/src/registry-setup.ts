// How an adapter is set up, quoted from the README files: the install commands and the code that a page needs once.
// A quote that is not found stops the build of the registry, so a change of a README cannot leave an old instruction here.
import type { Adapter } from './adapters.ts'
import { read } from './workspace.ts'

export type Setup = { install: string[]; code: string[]; note?: string; peers?: Record<string, string>; source: string[] }

/** What each block of the package's README is found by, and for a package without one the sentence that says so. */
const QUOTED: Record<Adapter, { code: string[]; note?: RegExp }> = {
  vue: { code: ['@import "tailwindcss";'] },
  react: { code: ["import '@ispa-tech/element-css/tokens.css'"] },
  svelte: { code: [], note: /^There is nothing else to set up\..*$/m },
  astro: { code: [], note: /^There is nothing else to set up\..*$/m },
  html: { code: ['<link rel="stylesheet" href="element.css">', "import '@ispa-tech/element-html/element.css'"] },
  blade: { code: ['@import "tailwindcss";', 'Alpine.plugin('] },
}

export function setupOf(adapter: Adapter, pack: string): Setup {
  const file = `packages/${adapter}/README.md`
  const text = read(file)
  const blocks = [...text.matchAll(/^```\w*\n([\s\S]*?)^```$/gm)].map((one) => one[1]!.trim())
  const found = <T>(value: T | undefined, what: string, where: string): T => {
    if (value === undefined) throw new Error(`${where}: ${what} was not found, and the registry quotes it`)
    return value
  }
  // The package's own commands; for one whose README has none, those in the table "Choose a package" of the main README.
  const own = blocks.flatMap((block) => block.split('\n')).filter((line) => /^(npm install|composer require) .*ispa-tech\//.test(line))
  const row = own.length ? '' : found(read('README.md').split('\n').find((line) => line.startsWith('|') && new RegExp(`install \`?[^|]*${pack}|require ${pack}`).test(line)), `the row of ${pack}`, 'README.md')
  const { note } = QUOTED[adapter]
  // A peer of this workspace is released with the package and is in the install command.
  const manifest = adapter === 'blade' ? {} : (JSON.parse(read(`packages/${adapter}/package.json`)) as { peerDependencies?: Record<string, string> })
  const peers = Object.entries(manifest.peerDependencies ?? {}).filter(([, range]) => !range.startsWith('workspace:'))
  return {
    install: own.length ? own : [...row.matchAll(/`((?:npm install|composer require) [^`]+)`/g)].map((one) => one[1]!),
    code: QUOTED[adapter].code.map((mark) => found(blocks.find((block) => block.includes(mark)), mark, file)),
    ...(note && { note: found(text.match(note)?.[0], String(note), file) }),
    ...(peers.length && { peers: Object.fromEntries(peers) }),
    source: own.length ? [file] : ['README.md', file],
  }
}
