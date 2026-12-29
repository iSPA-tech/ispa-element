// dist/element.css: the tokens, every component of @ispa-tech/element-css and the rules of this package, in one file.
// dist/base.css: the rules of this package alone, for a page that takes the components one by one.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { transform } from 'lightningcss'

const here = path.resolve(import.meta.dirname, '..')
const all = fileURLToPath(import.meta.resolve('@ispa-tech/element-css/all.css'))
const code = [all, path.join(here, 'src/element.css')].map((file) => readFileSync(file, 'utf8')).join('\n')
const { code: min } = transform({ filename: 'element.css', code: Buffer.from(code), minify: true, targets: { chrome: 114 << 16, firefox: 128 << 16, safari: 17 << 16 } })
writeFileSync(path.join(here, 'dist/element.css'), `/* iSPA Element. MIT License. */\n${min.toString()}\n`)
copyFileSync(path.join(here, 'src/element.css'), path.join(here, 'dist/base.css'))
