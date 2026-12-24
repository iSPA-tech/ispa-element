// dist/element.css: the tokens, every component of @ispa-tech/element-css and the rules of this package, in one file.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { transform } from 'lightningcss'

const css = path.dirname(new URL(import.meta.resolve('@ispa-tech/element-css/tokens.css')).pathname)
const here = path.resolve(import.meta.dirname, '..')
const files = readdirSync(css).filter((file) => file.endsWith('.css') && file !== 'tokens.css').sort()
if (!files.includes('button.css')) throw new Error('build @ispa-tech/element-css first')
const code = [path.join(css, 'tokens.css'), ...files.map((file) => path.join(css, file)), path.join(here, 'src/element.css')].map((file) => readFileSync(file, 'utf8')).join('\n')
const { code: min } = transform({ filename: 'element.css', code: Buffer.from(code), minify: true, targets: { chrome: 114 << 16, firefox: 128 << 16, safari: 17 << 16 } })
writeFileSync(path.join(here, 'dist/element.css'), `/* iSPA Element. MIT License. */\n${min.toString()}\n`)
