#!/usr/bin/env node
/*
 * Builds and opens a real application of examples/, with the packages as they would be on npm:
 *
 *   node scripts/examples.mjs next|astro|sveltekit [folder]
 *
 * The packages are packed, the example is copied to a temporary folder, installed there from the packed files, built and started. Then
 * Chromium opens every page and uses the first one like a person would. A page that writes an error or a warning fails; so does a page
 * whose HTML had to be made again in the browser, because the framework writes one. A `folder` of your own stays, and the next run with
 * it starts what was built there.
 */
import { execFileSync, spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const { chromium } = createRequire(path.join(root, 'packages/gate/package.json'))('@playwright/test')
// The server and the reader are in two time zones, as on most sites.
const env = { ...process.env, TZ: 'UTC', NEXT_TELEMETRY_DISABLED: '1', ASTRO_TELEMETRY_DISABLED: '1' }
const run = (command, args, cwd) => execFileSync(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 1 << 26 })

/** The files under a folder with this ending, as `<id>/<name>`. */
const examplesIn = (from, ending) => readdirSync(path.join(root, from), { recursive: true, encoding: 'utf8' }).filter((file) => file.includes('/') && file.endsWith(ending)).map((file) => file.slice(0, -ending.length))

/** What each example needs: the packages, the command that starts the built site, and pages that are made for the check alone. */
const EXAMPLES = {
  next: {
    packages: ['core', 'css', 'react'],
    start: (port) => ['node_modules/.bin/next', ['start', '-p', port]],
    // Every React example of the documentation, on a page of its own.
    pages: () => {
      const from = 'apps/docs/src/react'
      const read = (file) => readFileSync(path.join(root, from, `${file}.tsx`), 'utf8')
      return [
        { file: 'app/each/demo.tsx', text: read('demo') },
        ...examplesIn(from, '.tsx').map((file) => ({
          route: `each/${file}`,
          file: `app/each/${file}/page.tsx`,
          // One moment for the server and the browser: a page takes it from its data.
          text: `'use client'\n${read(file).replace("'../demo'", "'../../demo'").replaceAll('Date.now()', String(Date.now()))}`,
        })),
      ]
    },
    // The examples of the documentation use an icon package.
    extra: { '@mdi/js': '^7.4.47' },
  },
  astro: {
    packages: ['core', 'css', 'html', 'astro'],
    // Without this flag Astro moves the server to the background when an AI agent runs the script, and it would stay there.
    start: (port) => ['node_modules/.bin/astro', ['preview', '--ignore-lock', '--port', port]],
    pages: () =>
      examplesIn('packages/astro/examples', '.astro').map((file) => ({
        route: `each/${file}`,
        file: `src/pages/each/${file}.astro`,
        text: readFileSync(path.join(root, 'packages/astro/examples', `${file}.astro`), 'utf8').replaceAll("'../../src/index.ts'", "'@ispa-tech/element-astro'").replace('\n---\n', '\n---\n<meta charset="utf-8" />\n'),
      })),
  },
  sveltekit: {
    packages: ['core', 'css', 'html', 'svelte'],
    start: () => [process.execPath, ['build/index.js']],
    pages: () =>
      examplesIn('apps/docs/src/svelte', '.svelte').map((file) => ({
        route: `each/${file}`,
        file: `src/routes/each/${file}/+page.svelte`,
        text: readFileSync(path.join(root, 'apps/docs/src/svelte', `${file}.svelte`), 'utf8').replaceAll('Date.now()', String(Date.now())),
      })),
  },
}

const [name, folder] = process.argv.slice(2)
const example = EXAMPLES[name]
if (!example) throw new Error(`Name one of: ${Object.keys(EXAMPLES).join(', ')}`)

const dir = folder ? path.resolve(folder) : mkdtempSync(path.join(tmpdir(), `element-${name}-`))
const app = path.join(dir, 'app')
let server
try {
  const pages = example.pages?.() ?? []
  if (!existsSync(app)) install(pages)
  const routes = ['', ...pages.flatMap(({ route }) => route ?? [])]

  // 3. The built site.
  const port = await new Promise((resolve) => {
    const probe = createServer().listen(0, () => {
      const { port } = probe.address()
      probe.close(() => resolve(String(port)))
    })
  })
  const url = `http://localhost:${port}/`
  const [command, args] = example.start(port)
  server = spawn(command, args, { cwd: app, env: { ...env, PORT: port, ORIGIN: url.slice(0, -1) }, stdio: ['ignore', 'ignore', 'inherit'] })
  for (let tries = 0; ; tries++) {
    if (await fetch(url).then((r) => r.ok, () => false)) break
    if (tries > 100) throw new Error(`${url} does not answer`)
    await new Promise((resolve) => setTimeout(resolve, 200))
  }

  // 4. Every page, without a script first and then with it.
  const browser = await chromium.launch()
  const failures = []
  try {
    const still = await (await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' })).newPage()
    const page = await browser.newPage({ timezoneId: 'Asia/Ho_Chi_Minh' })
    let messages = []
    page.on('console', (message) => ['error', 'warning'].includes(message.type()) && messages.push(message.text()))
    page.on('pageerror', (error) => messages.push(String(error)))
    for (const route of routes) {
      messages = []
      await still.goto(url + route)
      // A drawer is drawn in the browser alone.
      if (!route.includes('drawer') && !/<ispa-|class="[^"]*ispa-/.test(await still.content())) messages.push('no component in the HTML of the server')
      const sample = path.join(root, 'apps/docs/src/html', `${route.replace('each/', '')}.html`)
      if (route && example.packages.includes('html')) messages.push(...(await still.evaluate(moved, readFileSync(sample, 'utf8'))))
      await page.goto(url + route, { waitUntil: 'networkidle' })
      if (!route) await useTheOrdersPage(page).catch((error) => messages.push(String(error)))
      if (messages.length) failures.push(`/${route}\n    ${messages.join('\n    ').slice(0, 600)}`)
    }
  } finally {
    await browser.close()
  }
  console.log(failures.length ? `${name}: ${failures.length} of ${routes.length} pages failed\n${failures.join('\n')}` : `${name}: ${routes.length} pages passed`)
  process.exitCode = failures.length ? 1 : 0
} finally {
  server?.kill()
  if (!folder) rmSync(dir, { recursive: true, force: true })
}

function install(pages) {
  // 1. The packages, as npm would get them.
  mkdirSync(dir, { recursive: true })
  const packed = {}
  for (const pkg of example.packages) {
    const cwd = path.join(root, 'packages', pkg)
    run('pnpm', ['--silent', '--if-present', 'build'], cwd)
    const { filename } = JSON.parse(run('pnpm', ['pack', '--json', '--pack-destination', dir], cwd))
    packed[`@ispa-tech/element-${pkg}`] = `file:${path.resolve(dir, filename)}`
  }

  // 2. The example, with those packages.
  cpSync(path.join(root, 'examples', name), app, { recursive: true, filter: (file) => !/node_modules|\/\.(next|astro|svelte-kit)|\/(dist|build)$/.test(file.slice(root.length)) })
  const manifest = JSON.parse(readFileSync(path.join(app, 'package.json'), 'utf8'))
  for (const key of ['dependencies', 'devDependencies']) for (const dep of Object.keys(manifest[key] ?? {})) if (packed[dep]) manifest[key][dep] = packed[dep]
  Object.assign(manifest.dependencies, example.extra)
  writeFileSync(path.join(app, 'package.json'), JSON.stringify(manifest, null, 2))
  // The packages ask for each other by version. A workspace file of its own also keeps the folder out of any workspace above it.
  writeFileSync(path.join(app, 'pnpm-workspace.yaml'), `packages: []\noverrides:\n${Object.entries(packed).map(([dep, file]) => `  '${dep}': '${file}'\n`).join('')}onlyBuiltDependencies: [esbuild, sharp]\n`)
  for (const { file, text } of pages) {
    mkdirSync(path.dirname(path.join(app, file)), { recursive: true })
    writeFileSync(path.join(app, file), text)
  }
  console.log(`${name}: installing in ${app}`)
  run('pnpm', ['install', '--no-frozen-lockfile'], app)
  console.log(`${name}: building`)
  console.log(run('pnpm', ['run', 'build'], app).split('\n').slice(-12).join('\n'))
}

/**
 * Runs in the page: the first part that has another size, or another place in its component, than in the plain HTML sample on the same page. The unit
 * tests compare the elements, and cannot know whether a space between two of them shows.
 */
function moved(sample) {
  const component = (el) => {
    const around = el.parentElement.closest('[class*="ispa-"]')
    return around ? component(around) : el
  }
  const boxes = () =>
    [...document.body.querySelectorAll('[class*="ispa-"]')]
      .filter((el) => el.checkVisibility())
      .map((el) => {
        const [box, from] = [el, component(el)].map((it) => it.getBoundingClientRect())
        return [el.classList[0], ...[box.x - from.x, box.y - from.y, box.width, box.height].map((side) => side.toFixed(1))].join(' ')
      })
  const own = boxes()
  const template = document.createElement('template')
  template.innerHTML = sample
  const first = document.body.querySelector(`[class="${template.content.firstElementChild.className}"]`)
  if (!first) return ['the page does not start as the sample does']
  first.parentElement.replaceChildren(template.content)
  const wanted = boxes()
  const at = wanted.findIndex((box, i) => box !== own[i])
  return at < 0 && own.length === wanted.length ? [] : [`stands elsewhere than in the sample: ${own[at]}, not ${wanted[at]} (${own.length} and ${wanted.length} parts)`]
}

/** The same page in every example: a form, a table and a history in tabs. */
async function useTheOrdersPage(page) {
  page.setDefaultTimeout(5000)
  const button = (label) => page.getByRole('button', { name: label, exact: true })
  const dialog = page.getByRole('dialog')
  // The form: a missing name, then a whole order.
  await button('Place the order').click()
  await page.getByText('Enter a name').waitFor()
  await page.getByLabel('Name').fill('An Nguyen')
  await page.getByRole('combobox', { name: 'City' }).click()
  await page.getByRole('option', { name: 'Hanoi' }).click()
  await page.getByRole('combobox', { name: 'Day' }).click()
  await button('Today').click()
  await page.getByLabel('Guests').press('ArrowUp')
  await button('Place the order').click()
  await dialog.getByText('An Nguyen, 3 guests').waitFor()
  await dialog.getByRole('button', { name: 'OK' }).click()
  await dialog.waitFor({ state: 'hidden' })
  // The table: sorted, the second page, one order in a drawer.
  await page.getByRole('tab', { name: 'All orders' }).click()
  await page.getByRole('button', { name: /^Total/ }).click()
  // A button where the page has a state, else a link to the next part of the list.
  await page.getByRole('button', { name: /^(Page )?2$/ }).or(page.getByRole('link', { name: '2', exact: true })).click()
  await page.getByRole('cell').getByRole('button').first().click()
  await dialog.getByText(/^(An Nguyen|Binh Tran|Chi Le): \d+$/).waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await page.getByRole('tab', { name: 'History' }).click()
  await page.getByText('Payment received').waitFor()
}
