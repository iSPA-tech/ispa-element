// Pictures of the samples in src/examples from the iPhone simulator, for the documentation site: <id>-light.png and <id>-dark.png.
// Usage: node shots.mjs <name or id of a simulator with Expo Go> <folder> [id …]
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'

const [device, folder, ...only] = process.argv.slice(2)
if (!device || !folder) throw new Error('Usage: node shots.mjs <simulator> <folder> [id …]')
const PORT = 8098
const METRO = 8096
const SCALE = 3

const here = import.meta.dirname
const ids = only.length ? only : readdirSync(path.join(here, 'src/examples')).map((file) => path.basename(file, '.tsx'))
const jobs = ids.flatMap((id) => ['light', 'dark'].map((theme) => ({ id, theme })))
let current
mkdirSync(folder, { recursive: true })

const server = createServer(async (request, response) => {
  if (request.url === '/job') {
    current = jobs.shift()
    response.end(JSON.stringify(current ?? null))
    if (!current) stop(0)
    return
  }
  let body = ''
  for await (const chunk of request) body += chunk
  const { top, height } = JSON.parse(body)
  const file = path.join(folder, `${current.id}-${current.theme}.png`)
  execFileSync('xcrun', ['simctl', 'io', device, 'screenshot', file], { stdio: 'ignore' })
  const [, width, full] = /pixelWidth: (\d+)\s+pixelHeight: (\d+)/.exec(execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file], { encoding: 'utf8' }))
  const rows = Math.round(height * SCALE)
  // sips cuts nothing when the part ends exactly at the last row.
  const offset = Math.min(Math.round(top * SCALE), full - rows - 1)
  if (offset >= 0) execFileSync('sips', ['-c', String(rows), width, '--cropOffset', String(offset), '0', file], { stdio: 'ignore' })
  console.log(file)
  response.end('{}')
}).listen(PORT)

const metro = spawn('npx', ['expo', 'start', '--port', String(METRO)], {
  cwd: here,
  env: { ...process.env, CI: '1', EXPO_PUBLIC_SHOTS: `http://localhost:${PORT}` },
  stdio: ['ignore', 'pipe', 'inherit'],
  detached: true,
})
let opened = false
metro.stdout.on('data', (data) => {
  process.stdout.write(data)
  if (opened || !String(data).includes('Waiting on')) return
  opened = true
  // An app that is still open from the last time would not load again.
  spawnSync('xcrun', ['simctl', 'terminate', device, 'host.exp.Exponent'])
  execFileSync('xcrun', ['simctl', 'openurl', device, `exp://127.0.0.1:${METRO}`])
})

function stop(code) {
  server.close()
  process.kill(-metro.pid)
  process.exit(code)
}
process.on('SIGINT', () => stop(1))
