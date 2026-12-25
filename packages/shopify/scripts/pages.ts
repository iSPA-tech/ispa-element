// Renders the cases of the tests to static pages for the gate: apps/docs/public/shopify/<block>/<case>.html, with the files of the extension.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Cases } from '../test/cases.ts'
import { blocks, extension } from './build.ts'
import { renderBlock, schemaOf } from './liquid.ts'

const out = path.resolve(import.meta.dirname, '../../../apps/docs/public/shopify')
rmSync(out, { recursive: true, force: true })
cpSync(path.join(extension, 'assets'), path.join(out, 'assets'), { recursive: true })
const scripts = new Set(readdirSync(path.join(out, 'assets')).filter((file) => file.endsWith('.js')))
let count = 0
for (const block of blocks) {
  const { default: cases } = (await import(`../test/cases/${block}.ts`)) as { default: Cases }
  const { stylesheet, javascript } = schemaOf(block)
  for (const [name, scene] of Object.entries(cases)) {
    if (scene.empty) continue
    const body = (await renderBlock(block, scene)).replace('class="ispa-store', 'data-gate-target class="ispa-store')
    mkdirSync(path.join(out, block), { recursive: true })
    writeFileSync(
      path.join(out, block, `${name}.html`),
      `<!doctype html>
<html lang="${scene.locale ?? 'en'}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${block}/${name} (Shopify) · iSPA Element docs</title>
    <script src="/shopify-page.js"></script>
    <link rel="stylesheet" href="/shopify/assets/${stylesheet}">
    ${javascript && scripts.has(javascript) ? `<script src="/shopify/assets/${javascript}" defer></script>` : ''}
  </head>
  <body><main data-example-root${scene.settings?.scheme === 'dark' ? ' class="dark-section"' : ''}>${body}</main></body>
</html>
`,
    )
    count++
  }
}
console.log(`${count} pages in ${path.relative(process.cwd(), out)}`)
