import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { chromium, type Browser } from '@playwright/test'
import { compile } from 'tailwindcss'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// The ticker track pauses (button, hidden tab, hover, focus inside) by the cascade alone. That must hold when the site
// builds Tailwind with `important`, where every utility is !important and only specificity and source order are left:
// the pause rules have to win over the loop's animation rule on specificity, not on the `!` suffix.

const root = resolve(import.meta.dirname, '../../..')
const require = createRequire(import.meta.url)
const tailwindDir = dirname(require.resolve('tailwindcss/package.json'))

async function loadStylesheet(id: string, base: string) {
  const path =
    id === 'tailwindcss' ? resolve(tailwindDir, 'index.css')
    : id === '@ispa-tech/element-tokens' ? resolve(root, 'packages/tokens/tokens.css')
    : resolve(base, id)
  return { path, base: dirname(path), content: readFileSync(path, 'utf8') }
}

/** The quoted class strings of the track, as each adapter writes them. */
const adapters = {
  vue: readFileSync(resolve(root, 'packages/vue/src/components/i-ticker.vue'), 'utf8').match(/const trackClass = computed\(\(\) => \[([\s\S]*?)\n\]\)/)![1]!,
  blade: readFileSync(resolve(root, 'packages/blade/resources/views/components/ticker.blade.php'), 'utf8').match(/\$trackClass = ([\s\S]*?);\n/)![1]!,
}
const classesOf = (source: string) => [...source.matchAll(/'([^']*)'/g)].flatMap((m) => m[1]!.split(/\s+/)).filter(Boolean)

async function css(important: boolean, candidates: string[]) {
  const input = `@import "tailwindcss"${important ? ' important' : ''};\n@import "@ispa-tech/element-tokens";`
  const compiler = await compile(input, { base: root, loadStylesheet })
  return compiler.build(candidates)
}

let browser: Browser
beforeAll(async () => { browser = await chromium.launch() })
afterAll(async () => { await browser?.close() })

describe.each(Object.entries(adapters))('%s ticker track', (_adapter, source) => {
  const classes = classesOf(source)

  it.each([false, true])('pauses by the cascade (important mode: %s)', async (important) => {
    const page = await browser.newPage()
    await page.setContent(`<style>${await css(important, classes)}</style>
      <div id="root" class="group" data-loop="true" data-paused="false" data-hidden="false">
        <div data-part="track" class="${classes.join(' ')}"><a href="#x">Item</a></div>
      </div>
      <button id="away">Away</button>`)
    const state = () => page.evaluate(() => {
      const track = document.querySelector('[data-part="track"]')!
      return `${getComputedStyle(track).animationName} ${getComputedStyle(track).animationPlayState}`
    })
    const set = (name: string, value: string) => page.evaluate(([n, v]) => document.getElementById('root')!.setAttribute(n!, v!), [name, value])

    expect(await state()).toBe('marquee running')
    await set('data-paused', 'true')
    expect(await state()).toBe('marquee paused')
    await set('data-paused', 'false')
    await set('data-hidden', 'true')
    expect(await state()).toBe('marquee paused')
    await set('data-hidden', 'false')
    await page.focus('[data-part="track"] a')
    expect(await state()).toBe('marquee paused')
    await page.focus('#away')
    expect(await state()).toBe('marquee running')
    // The track moves, so the pointer goes to its box instead of waiting for it to stand still.
    const box = (await page.locator('[data-part="track"]').boundingBox())!
    await page.mouse.move(box.x + 5, box.y + box.height / 2)
    expect(await state()).toBe('marquee paused')
    await page.close()
  })
})
