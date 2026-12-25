#!/usr/bin/env node
/*
 * Builds and opens a real application of examples/, with the packages as they would be on npm:
 *
 *   node scripts/examples.mjs next|astro|sveltekit|laravel-rust|laravel-rust-vue|laravel-rust-svelte [folder]
 *
 * The packages are packed, the example is copied to a temporary folder, installed there from the packed files, built and started. Then
 * Chromium opens every page and uses the first one like a person would. A page that writes an error or a warning fails; so does a page
 * whose HTML had to be made again in the browser, because the framework writes one. A `folder` of your own stays, and the next run with
 * it starts what was built there.
 *
 * The laravel-rust examples need git, npm and Rust 1.99. They clone the starter of Laravel Rust, put the files of examples/ on it and run
 * the real application, with SQLite as its database and the SSR server of Inertia beside it.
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
const env = { ...process.env, TZ: 'UTC', LOG_LEVEL: 'warn', NEXT_TELEMETRY_DISABLED: '1', ASTRO_TELEMETRY_DISABLED: '1' }
const run = (command, args, cwd) => execFileSync(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 1 << 26 })

/** The files under a folder with this ending, as `<id>/<name>`. */
const examplesIn = (from, ending) => readdirSync(path.join(root, from), { recursive: true, encoding: 'utf8' }).filter((file) => file.includes('/') && file.endsWith(ending)).map((file) => file.slice(0, -ending.length))

/** Laravel Rust is at 0.x and changes often: the starter that the examples were written for. */
const STARTER = 'v0.5.0'

/** One front end of Laravel Rust. `setup` holds the commands that turn the starter, which comes with React, into it. */
const laravelRust = ({ from, ending, ssr = true, ...rest }) => ({
  starter: true,
  ssr,
  start: () => [...(ssr ? [[process.execPath, ['bootstrap/ssr/app.js']]] : []), ['cargo', ['run', '--quiet']]],
  pages: () => [
    ...examplesIn(from, ending).map((file) => ({
      route: `each/${file}`,
      file: `resources/js/pages/each/${file}${ending}`,
      text: readFileSync(path.join(root, from, `${file}${ending}`), 'utf8').replaceAll('Date.now()', String(Date.now())),
    })),
    {
      file: 'src/routes/web.rs',
      text: readFileSync(path.join(root, 'examples/laravel-rust/src/routes/web.rs'), 'utf8').replace(
        '    route.fallback',
        '    route.get("/each/{*page}", async |Params(page): Params<String>| laravel::inertia::render(format!("each/{page}"), ()));\n    route.fallback',
      ),
    },
  ],
  ...rest,
})
const withoutReact = ['npm', ['uninstall', '@inertiajs/react', '@vitejs/plugin-react', 'react', 'react-dom', '@types/react', '@types/react-dom']]

/** What each example needs: the packages, the commands that start the built site, and pages that are made for the check alone. */
const EXAMPLES = {
  next: {
    packages: ['core', 'css', 'react'],
    start: (port) => [['node_modules/.bin/next', ['start', '-p', port]]],
    // Every React example of the documentation, on a page of its own.
    pages: () =>
      examplesIn('apps/docs/src/react', '.tsx').map((file) => ({
        route: `each/${file}`,
        file: `app/each/${file}/page.tsx`,
        // One moment for the server and the browser: a page takes it from its data.
        text: `'use client'\n${readFileSync(path.join(root, 'apps/docs/src/react', `${file}.tsx`), 'utf8').replaceAll('Date.now()', String(Date.now()))}`,
      })),
    // The examples of the documentation use an icon package.
    extra: { '@mdi/js': '^7.4.47' },
  },
  astro: {
    packages: ['core', 'css', 'html', 'astro'],
    // Without this flag Astro moves the server to the background when an AI agent runs the script, and it would stay there.
    start: (port) => [['node_modules/.bin/astro', ['preview', '--ignore-lock', '--port', port]]],
    pages: () =>
      examplesIn('packages/astro/examples', '.astro').map((file) => ({
        route: `each/${file}`,
        file: `src/pages/each/${file}.astro`,
        text: readFileSync(path.join(root, 'packages/astro/examples', `${file}.astro`), 'utf8').replaceAll("'../../src/index.ts'", "'@ispa-tech/element-astro'").replace('\n---\n', '\n---\n<meta charset="utf-8" />\n'),
      })),
  },
  sveltekit: {
    packages: ['core', 'css', 'html', 'svelte'],
    start: () => [[process.execPath, ['build/index.js']]],
    pages: () =>
      examplesIn('apps/docs/src/svelte', '.svelte').map((file) => ({
        route: `each/${file}`,
        file: `src/routes/each/${file}/+page.svelte`,
        text: readFileSync(path.join(root, 'apps/docs/src/svelte', `${file}.svelte`), 'utf8').replaceAll('Date.now()', String(Date.now())),
      })),
  },
  'laravel-rust': laravelRust({
    packages: ['core', 'css', 'react'],
    setup: [['npm', ['install', '@mdi/js']]],
    from: 'apps/docs/src/react',
    ending: '.tsx',
  }),
  'laravel-rust-vue': laravelRust({
    packages: ['core', 'tokens', 'vue'],
    // The select, the pickers and the panels that float read `document` while they render, so a server cannot draw them.
    ssr: false,
    setup: [
      withoutReact,
      ['npm', ['install', 'vue', '@inertiajs/vue3', '@vitejs/plugin-vue', '@jamescoyle/vue-icon', 'dayjs', 'apexcharts', '@mdi/js']],
      ['npm', ['install', '--save-dev', 'vue-tsc']],
      ['npm', ['pkg', 'set', 'scripts.types:check=vue-tsc --noEmit']],
    ],
    from: 'apps/docs/src/examples',
    ending: '.vue',
  }),
  'laravel-rust-svelte': laravelRust({
    packages: ['core', 'css', 'html', 'svelte'],
    setup: [
      withoutReact,
      ['npm', ['install', 'svelte', '@inertiajs/svelte', '@sveltejs/vite-plugin-svelte']],
      ['npm', ['install', '--save-dev', 'svelte-check']],
      ['npm', ['pkg', 'set', 'scripts.types:check=svelte-check --tsconfig ./tsconfig.json']],
    ],
    from: 'apps/docs/src/svelte',
    ending: '.svelte',
  }),
}

const [name, folder] = process.argv.slice(2)
const example = EXAMPLES[name]
if (!example) throw new Error(`Name one of: ${Object.keys(EXAMPLES).join(', ')}`)

const dir = folder ? path.resolve(folder) : mkdtempSync(path.join(tmpdir(), `element-${name}-`))
const app = path.join(dir, 'app')
let servers = []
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
  servers = example.start(port).map(([command, args]) =>
    spawn(command, args, { cwd: app, env: { ...env, PORT: port, SERVER_PORT: port, ORIGIN: url.slice(0, -1) }, stdio: ['ignore', 'ignore', 'inherit'] }),
  )
  for (let tries = 0; ; tries++) {
    if (await fetch(url).then((r) => r.ok, () => false)) break
    if (tries > 100) throw new Error(`${url} does not answer`)
    await new Promise((resolve) => setTimeout(resolve, 200))
  }

  // 4. Every page, without a script first and then with it.
  const browser = await chromium.launch()
  const failures = []
  try {
    // Four at a time, each with pages of its own.
    const left = [...routes]
    await Promise.all(Array.from({ length: 4 }, async () => {
      const still = await (await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' })).newPage()
      const page = await browser.newPage({ timezoneId: 'Asia/Ho_Chi_Minh' })
      let messages = []
      page.on('console', (message) => ['error', 'warning'].includes(message.type()) && messages.push(message.text()))
      page.on('pageerror', (error) => messages.push(String(error)))
      for (let route; (route = left.shift()) !== undefined; ) {
        messages = []
        await still.goto(url + route)
        // A drawer is drawn in the browser alone.
        if (example.ssr !== false && !route.includes('drawer') && !/<ispa-|class="[^"]*ispa-/.test(await still.content())) messages.push('no component in the HTML of the server')
        const sample = path.join(root, 'apps/docs/src/html', `${route.replace('each/', '')}.html`)
        if (route && example.packages.includes('html')) messages.push(...(await still.evaluate(moved, readFileSync(sample, 'utf8'))))
        await page.goto(url + route, { waitUntil: 'networkidle' })
        if (!route) await useTheOrdersPage(page).catch((error) => messages.push(String(error)))
        if (messages.length) failures.push(`/${route}\n    ${messages.join('\n    ').slice(0, 600)}`)
      }
    }))
  } finally {
    await browser.close()
  }
  console.log(failures.length ? `${name}: ${failures.length} of ${routes.length} pages failed\n${failures.join('\n')}` : `${name}: ${routes.length} pages passed`)
  process.exitCode = failures.length ? 1 : 0
} finally {
  for (const server of servers) server.kill()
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
  if (example.starter) return onTheStarter(Object.values(packed), pages)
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

/** The second step for Laravel Rust: a new application, set up as its guide on element.ispa.tech says. */
function onTheStarter(packed, pages) {
  run('git', ['clone', '--quiet', '--depth', '1', '--branch', STARTER, '-c', 'advice.detachedHead=false', 'https://github.com/laravel/rust.git', app], dir)
  console.log(`${name}: installing in ${app}`)
  run('npm', ['ci'], app)
  for (const [command, args] of example.setup) run(command, args, app)
  run('npm', ['install', ...packed], app)
  if (name !== 'laravel-rust') for (const file of ['app.tsx', 'pages', 'welcome']) rmSync(path.join(app, 'resources/js', file), { recursive: true })
  for (const from of new Set(['laravel-rust/src', name])) cpSync(path.join(root, 'examples', from), from === name ? app : path.join(app, 'src'), { recursive: true })
  for (const { file, text } of pages) {
    mkdirSync(path.dirname(path.join(app, file)), { recursive: true })
    writeFileSync(path.join(app, file), text)
  }
  // SQLite needs no server of its own.
  const change = (file, changes) => writeFileSync(path.join(app, file), changes.reduce((text, [from, to]) => text.replace(from, to), readFileSync(path.join(app, file), 'utf8')))
  change('Cargo.toml', [['database-postgres', 'database-sqlite']])
  cpSync(path.join(app, '.env.example'), path.join(app, '.env'))
  change('.env', [
    ['DB_CONNECTION=postgres', 'DB_CONNECTION=sqlite'],
    [/^DATABASE_URL=.*/m, 'DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc'],
    ['INERTIA_SSR=false', `INERTIA_SSR=${example.ssr}`],
  ])
  console.log(`${name}: building`)
  run('npm', ['run', 'types:check'], app)
  console.log(run('npm', ['run', 'build:ssr'], app).split('\n').slice(-6).join('\n'))
  run('cargo', ['build', '--quiet'], app)
  run('cargo', ['run', '--quiet', '--', 'key:generate'], app)
  run('cargo', ['run', '--quiet', '--', 'migrate', '--no-interaction'], app)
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
  // A button in the head of the column, or the head itself.
  await page.getByRole('columnheader', { name: /^Total/ }).or(page.getByRole('button', { name: /^Total/ })).last().click()
  // A button where the page has a state, else a link to the next part of the list.
  await page.getByRole('button', { name: /^(Page )?2$/ }).or(page.getByRole('link', { name: '2', exact: true })).click()
  await page.getByRole('cell').getByRole('button').first().click()
  await dialog.getByText(/^(An Nguyen|Binh Tran|Chi Le): \d+$/).waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await page.getByRole('tab', { name: 'History' }).click()
  await page.getByText('Payment received').waitFor()
}
