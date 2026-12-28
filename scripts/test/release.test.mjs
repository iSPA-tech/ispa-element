import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  checkProblems,
  commitOfProvenance,
  commitProblems,
  flutterVersions,
  INTEGRATION,
  isCalver,
  isRealNpm,
  MAIN,
  manifestProblems,
  newNumberProblems,
  npmState,
  originProblems,
  planPublish,
  publishOrder,
  refProblems,
  sourceProblems,
} from '../lib/release.mjs'

const V = '2026.12.21'
const SHA = 'a'.repeat(40)
const OTHER = 'b'.repeat(40)
const state = (name, over = {}) => ({ name, latest: '2026.12.19', used: false, ...over })

// Answers per path; what is not listed is a 404.
let server
let answers = {}
beforeAll(async () => {
  server = createServer((request, response) => {
    const answer = answers[request.url.split('?')[0]]
    response.statusCode = typeof answer === 'number' ? answer : answer ? 200 : 404
    response.end(JSON.stringify(answer ?? {}))
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
})
afterAll(() => server.close())
beforeEach(() => {
  answers = {}
  const at = `http://127.0.0.1:${server.address().port}`
  vi.stubEnv('RELEASE_NPM_REGISTRY', at)
  vi.stubEnv('RELEASE_PUB_API', `${at}/pub`)
  vi.stubEnv('GITHUB_API_URL', at)
  vi.stubEnv('GITHUB_REPOSITORY', 'o/r')
  vi.stubEnv('GITHUB_SHA', '')
})

const folders = []
afterEach(() => {
  vi.unstubAllEnvs()
  for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true })
})

/** A small copy of the repository after release-calver.mjs, committed. */
function tree(change = () => {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'release-test-'))
  folders.push(root)
  const files = {
    'packages/core/package.json': { name: '@ispa-tech/element-core', version: V },
    'packages/core/CHANGELOG.md': `# core\n\n## ${V}\n`,
    'packages/vue/package.json': { name: '@ispa-tech/element-vue', version: V, dependencies: { '@ispa-tech/element-core': 'workspace:*' } },
    'packages/vue/CHANGELOG.md': `# vue\n\n## ${V}\n`,
    'packages/shopify/package.json': { name: '@ispa-tech/element-shopify', version: V, private: true },
    'packages/gate/package.json': { name: '@ispa-tech/element-gate', version: '0.0.0', private: true },
    'packages/flutter/pubspec.yaml': `name: ispa_element\nversion: ${V}\n`,
    '.changeset/config.json': {},
  }
  change(files)
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
    writeFileSync(path.join(root, file), typeof content === 'string' ? content : JSON.stringify(content))
  }
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: root, encoding: 'utf8' }).trim()
  git('init', '-q')
  git('add', '.')
  git('commit', '-qm', 'version')
  return { root, sha: git('rev-parse', 'HEAD'), git }
}

describe('the version commit', () => {
  it('accepts CalVer only', () => {
    expect(['2026.12.21', '2027.1.0'].every(isCalver)).toBe(true)
    expect(['2026.12.021', '2026.01.1', '2026.13.1', '2.0.0-next.1', '2026.12.21-1', '', undefined].some(isCalver)).toBe(false)
    expect(sourceProblems(tree().root, '2.0.0-next.1')).toHaveLength(1)
  })

  it('accepts a finished version commit', () => {
    expect(sourceProblems(tree().root, V)).toEqual([])
  })

  it.each([
    ['one package with another number', (f) => (f['packages/core/package.json'].version = '2026.12.20'), 'element-core has version 2026.12.20'],
    ['the Shopify extension with another number', (f) => (f['packages/shopify/package.json'].version = '2026.12.19'), 'element-shopify has version'],
    ['the Flutter package with another number', (f) => (f['packages/flutter/pubspec.yaml'] = 'version: 2026.12.20\n'), 'Flutter package has version 2026.12.20'],
    ['a caret pin', (f) => (f['packages/vue/package.json'].dependencies['@ispa-tech/element-core'] = 'workspace:^'), 'not exact'],
    ['a written range', (f) => (f['packages/vue/package.json'].peerDependencies = { '@ispa-tech/element-core': `^${V}` }), 'not exact'],
    ['an exact pin to another number', (f) => (f['packages/vue/package.json'].dependencies['@ispa-tech/element-core'] = '2026.12.19'), 'not exact'],
    ['a pending changeset, so no version of release-calver.mjs', (f) => (f['.changeset/new-thing.md'] = 'x'), '1 changesets are pending'],
    ['pre mode', (f) => (f['.changeset/pre.json'] = {}), 'pre mode'],
    ['a changelog without the number', (f) => (f['packages/core/CHANGELOG.md'] = '# core\n'), 'CHANGELOG.md'],
  ])('refuses %s', (_, change, text) => {
    const problems = sourceProblems(tree(change).root, V)
    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain(text)
  })
})

describe('the packed files', () => {
  const core = { name: 'core', version: V }
  const vue = { name: 'vue', version: V, dependencies: { core: V, vue3: '^3' } }

  it('accepts exact pins and refuses anything else', () => {
    expect(manifestProblems([core, vue], V)).toEqual([])
    expect(manifestProblems([core, { ...vue, dependencies: { core: `^${V}` } }], V)).toHaveLength(1)
    expect(manifestProblems([core, { ...vue, dependencies: { core: '2026.12.19' } }], V)).toHaveLength(1)
    expect(manifestProblems([core, { ...vue, dependencies: { contracts: 'workspace:*' } }], V)).toHaveLength(1)
    expect(manifestProblems([{ ...core, version: '2026.12.20' }, vue], V)).toHaveLength(1)
  })

  it('puts dependencies first, peers too, and refuses a circle', () => {
    const a = { name: 'a', dependencies: { z: V } }
    const z = { name: 'z', peerDependencies: { m: V } }
    const m = { name: 'm' }
    expect(publishOrder([a, m, z]).map(({ name }) => name)).toEqual(['m', 'z', 'a'])
    expect(() => publishOrder([a, { name: 'z', dependencies: { a: V } }])).toThrow('circle')
  })
})

describe('the commit', () => {
  it('has to be the checkout, the commit of the run and unchanged', () => {
    const { root, sha } = tree()
    expect(commitProblems(root, sha, sha)).toEqual([])
    expect(commitProblems(root, sha.slice(0, 8), sha)[0]).toContain('not a full commit SHA')
    expect(commitProblems(root, OTHER, sha)).toHaveLength(2)
    expect(commitProblems(root, sha, OTHER)).toEqual([`The run was started for ${OTHER}, but ${sha} was requested.`])
    writeFileSync(path.join(root, 'untracked'), '')
    expect(commitProblems(root, sha, sha)).toEqual([])
    writeFileSync(path.join(root, 'packages/core/CHANGELOG.md'), 'changed')
    expect(commitProblems(root, sha, sha)[0]).toContain('Tracked files differ')
  })

  it('comes from v2, and for a resumed release also from release/<version>', () => {
    expect(refProblems('refs/heads/v2', V, 'publish')).toEqual([])
    expect(refProblems('refs/heads/v2', V, 'resume')).toEqual([])
    expect(refProblems(`refs/heads/release/${V}`, V, 'resume')).toEqual([])
    expect(refProblems(`refs/heads/release/${V}`, V, 'publish')).toHaveLength(1)
    expect(refProblems('refs/heads/release/2026.12.20', V, 'resume')).toHaveLength(1)
    expect(refProblems('refs/heads/main', V, 'publish')).toHaveLength(1)
  })
})

describe('the checks of the commit', () => {
  const run = (over = {}) => ({ id: 7, head_sha: SHA, event: 'push', head_branch: 'v2', path: INTEGRATION.path, ...over })
  const given = (runs, conclusion, over = {}) => {
    answers['/repos/o/r/actions/workflows/integrate.yml/runs'] = { workflow_runs: runs }
    answers['/repos/o/r/actions/runs/7/jobs'] = { jobs: [{ name: 'verify / verify', head_sha: SHA, conclusion, status: 'in_progress', ...over }] }
  }

  it('accepts a successful verify, whatever the other jobs of the run did', async () => {
    given([run({ conclusion: 'failure' })], 'success')
    expect(await checkProblems(SHA)).toEqual([])
  })

  it.each(['failure', 'cancelled', 'skipped', 'timed_out', null])('refuses verify = %s', async (conclusion) => {
    given([run()], conclusion)
    expect(await checkProblems(SHA)).toHaveLength(1)
  })

  it.each([
    ['another commit', { head_sha: OTHER }],
    ['a pull request', { event: 'pull_request' }],
    ['another branch', { head_branch: 'review/x' }],
    ['another workflow', { path: '.github/workflows/other.yml' }],
  ])('does not count a run of %s', async (_, over) => {
    given([run(over)], 'success')
    expect((await checkProblems(SHA))[0]).toContain('no run of integrate.yml')
  })

  it('does not let an old success stand for a newer failure', async () => {
    given([run({ id: 6 }), run()], 'failure')
    answers['/repos/o/r/actions/runs/6/jobs'] = { jobs: [{ name: 'verify / verify', head_sha: SHA, conclusion: 'success' }] }
    expect(await checkProblems(SHA)).toHaveLength(1)
  })

  it('does not count a job of another name, and stops when GitHub does not answer', async () => {
    given([run()], 'success', { name: 'verify' })
    expect((await checkProblems(SHA))[0]).toContain('missing')
    answers['/repos/o/r/actions/workflows/integrate.yml/runs'] = 403
    await expect(checkProblems(SHA)).rejects.toThrow('could not be read')
  })

  it('takes a commit of main for the examples site, not for a release', async () => {
    answers['/repos/o/r/actions/workflows/ci.yml/runs'] = { workflow_runs: [run({ id: 9, head_branch: 'main', path: MAIN.path })] }
    answers['/repos/o/r/actions/runs/9/jobs'] = { jobs: [{ name: 'verify', head_sha: SHA, conclusion: 'success' }] }
    expect(await checkProblems(SHA, [INTEGRATION, MAIN])).toEqual([])
    expect(await checkProblems(SHA)).toHaveLength(1)
  })
})

describe('the registries', () => {
  it('sees a version that is on npm, in the list only, or withdrawn', async () => {
    answers['/@s%2fa'] = { 'dist-tags': { latest: '2026.12.19' }, versions: { '2026.12.19': {} }, time: { '2026.12.18': 'x' } }
    expect(await npmState('@s/a', V)).toMatchObject({ used: false, latest: '2026.12.19' })
    expect((await npmState('@s/a', '2026.12.19')).used).toBe(true)
    expect((await npmState('@s/a', '2026.12.18')).used).toBe(true)
    // The list is behind, the version itself answers already.
    answers[`/@s%2fa/${V}`] = { dist: { integrity: 'sha512-x' } }
    expect(await npmState('@s/a', V)).toMatchObject({ used: true, integrity: 'sha512-x' })
  })

  it('stops when a registry does not answer', async () => {
    answers['/@s%2fa'] = 401
    await expect(npmState('@s/a', V)).rejects.toThrow('could not be read')
    await expect(flutterVersions()).rejects.toThrow('pub.dev')
  })

  it('reads the versions of the Flutter package', async () => {
    answers['/pub/packages/ispa_element'] = { versions: [{ version: '2026.12.20' }] }
    expect(await flutterVersions()).toEqual(['2026.12.20'])
  })

  it('knows the real npm in every spelling, so that a local publish stops', () => {
    for (const url of ['', 'https://registry.npmjs.org', 'http://registry.npmjs.org/', 'https://registry.npmjs.com/']) {
      vi.stubEnv('RELEASE_NPM_REGISTRY', url)
      expect(isRealNpm()).toBe(true)
    }
    vi.stubEnv('RELEASE_NPM_REGISTRY', 'http://127.0.0.1:4873/')
    expect(isRealNpm()).toBe(false)
  })
})

describe('the number', () => {
  it('is free on both registries and higher than what is published', () => {
    expect(newNumberProblems(V, [state('a')], ['2026.12.20'])).toEqual([])
    expect(newNumberProblems('2026.12.20', [state('a')], ['2026.12.20'])[0]).toContain('pub.dev already has')
    expect(newNumberProblems(V, [state('a', { used: true }), state('b')], [])[0]).toContain('1 of 2 packages: a')
    expect(newNumberProblems('2026.12.9', [state('a')], [])[0]).toContain('lower than 2026.12.19')
    expect(newNumberProblems('2026.12.18', [state('a', { latest: '2026.12.1' })], ['2026.12.20'])[0]).toContain('lower than 2026.12.20')
  })
})

describe('what a run publishes', () => {
  const plan = (mode, used, over = {}) =>
    planPublish({ version: V, mode, flutter: ['2026.12.20'], states: ['a', 'b', 'c'].map((n) => state(n, { used: used.includes(n), ...over })) })

  it('publish: everything or nothing', () => {
    expect(plan('publish', [])).toEqual({ problems: [], missing: ['a', 'b', 'c'] })
    expect(plan('publish', ['b']).problems[0]).toContain('1 of 3 packages: b')
    expect(plan('publish', ['a', 'b', 'c']).problems[0]).toContain('3 of 3')
  })

  it('resume: only what is missing', () => {
    expect(plan('resume', ['b'])).toEqual({ problems: [], missing: ['a', 'c'] })
    expect(plan('resume', ['a', 'b', 'c'])).toEqual({ problems: [], missing: [] })
    expect(plan('resume', []).problems[0]).toContain('nothing to resume')
    expect(plan('resume', ['b'], { latest: '2026.12.22' }).problems[0]).toContain('backwards')
    expect(plan('force', []).problems).toHaveLength(1)
  })

  it('pub.dev stops a first publish, not a resumed one', () => {
    const states = [state('a', { used: true }), state('b')]
    expect(planPublish({ version: V, mode: 'resume', states, flutter: [V] }).problems).toEqual([])
    expect(planPublish({ version: V, mode: 'publish', states: [state('a')], flutter: [V] }).problems).toHaveLength(1)
  })
})

describe('where the published part of a release came from', () => {
  // The shape npm answered for @ispa-tech/element-core 2026.12.19 on 2026-12-28.
  const provenance = (commit, repository = 'iSPA-tech/ispa-element') => ({
    attestations: [
      { predicateType: 'https://github.com/npm/attestation/tree/main/specs/publish/v0.1', bundle: {} },
      {
        predicateType: 'https://slsa.dev/provenance/v1',
        bundle: {
          dsseEnvelope: {
            payload: Buffer.from(
              JSON.stringify({
                predicate: {
                  buildDefinition: {
                    resolvedDependencies: [{ uri: `git+https://github.com/${repository}@refs/heads/v2`, digest: { gitCommit: commit } }],
                  },
                },
              }),
            ).toString('base64'),
          },
        },
      },
    ],
  })
  const published = () => [
    state('a', { used: true, integrity: 'sha512-1', attestations: `${process.env.GITHUB_API_URL}/attestations` }),
    state('b'),
  ]

  it('reads the commit from the provenance', () => {
    expect(commitOfProvenance(provenance(SHA))).toBe(SHA)
    expect(commitOfProvenance(provenance(SHA, 'someone/else'))).toBe(null)
    expect(commitOfProvenance(null)).toBe(null)
  })

  it('accepts the same commit, without provenance the same file, and nothing without proof', async () => {
    answers['/attestations'] = provenance(SHA)
    expect(await originProblems(published(), SHA, new Map())).toEqual([])
    answers['/attestations'] = provenance(OTHER)
    expect((await originProblems(published(), SHA, new Map()))[0]).toContain(`was built from ${OTHER}`)
    // Another commit stays another commit, also when it packs to the same file.
    expect(await originProblems(published(), SHA, new Map([['a', 'sha512-1']]))).toHaveLength(1)
    const bare = [state('a', { used: true, integrity: 'sha512-1' })]
    expect(await originProblems(bare, SHA, new Map([['a', 'sha512-1']]))).toEqual([])
    expect(await originProblems(bare, SHA, new Map([['a', 'sha512-2']]))).toHaveLength(1)
    expect((await originProblems([state('a', { used: true })], SHA, new Map()))[0]).toContain('does not prove')
  })
})
