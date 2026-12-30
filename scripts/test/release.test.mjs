import { execFile, execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  checkProblems,
  closingReport,
  commitOfProvenance,
  commitProblems,
  flutterVersions,
  INTEGRATION,
  isCalver,
  isRealNpm,
  MAIN,
  manifestProblems,
  newNumberProblems,
  integrityOf,
  npmState,
  npmStates,
  pendingChangesets,
  planPublish,
  publishOrder,
  refProblems,
  sourceProblems,
} from '../lib/release.mjs'

const V = '2026.12.21'
const SHA = 'a'.repeat(40)
const OTHER = 'b'.repeat(40)
const state = (name, over = {}) => ({ name, known: true, latest: '2026.12.19', used: false, commit: over.used ? SHA : null, ...over })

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
    ['pre mode', (f) => (f['.changeset/pre.json'] = {}), 'pre mode'],
    ['a changelog without the number', (f) => (f['packages/core/CHANGELOG.md'] = '# core\n'), 'CHANGELOG.md'],
  ])('refuses %s', (_, change, text) => {
    const problems = sourceProblems(tree(change).root, V)
    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain(text)
  })
})

describe('a changeset merged after the version commit', () => {
  it('is named, and does not stop the number that nobody has yet', () => {
    const { root } = tree((f) => (f['.changeset/new-thing.md'] = 'x'))
    expect(sourceProblems(root, V)).toEqual([])
    expect(pendingChangesets(root)).toEqual(['new-thing.md'])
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

  it('comes from v2, or from release/<version> when v2 has moved on', () => {
    expect(refProblems('refs/heads/v2', V)).toEqual([])
    expect(refProblems(`refs/heads/release/${V}`, V)).toEqual([])
    expect(refProblems('refs/heads/release/2026.12.20', V)).toHaveLength(1)
    expect(refProblems('refs/heads/main', V)).toHaveLength(1)
    expect(refProblems('refs/tags/v2', V)).toHaveLength(1)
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
    answers[`/@s%2fa/${V}`] = { dist: {} }
    expect(await npmState('@s/a', V)).toMatchObject({ used: true, commit: null })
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
    planPublish({ version: V, sha: SHA, mode, flutter: ['2026.12.20'], states: ['a', 'b', 'c'].map((n) => state(n, { used: used.includes(n), ...over })) })
  const text = (...args) => plan(...args).problems.join('\n')

  it('nothing on npm: publish, from whatever commit passed the checks', () => {
    expect(plan('publish', [])).toEqual({ problems: [], missing: ['a', 'b', 'c'] })
    expect(text('resume', [])).toContain('nothing to resume')
  })

  it('something on npm: only resume, only from its commit, only what is missing', () => {
    expect(text('publish', ['b'])).toContain('1 of 3 packages: b')
    expect(plan('resume', ['b'])).toEqual({ problems: [], missing: ['a', 'c'] })
    expect(text('resume', ['b'], { commit: OTHER })).toContain(`b on npm was built from ${OTHER}`)
    expect(text('resume', ['b'], { commit: null })).toContain('does not prove its commit')
  })

  it('everything on npm: nothing to do from its commit, refused from another', () => {
    expect(text('publish', ['a', 'b', 'c'])).toContain('3 of 3')
    expect(plan('resume', ['a', 'b', 'c'])).toEqual({ problems: [], missing: [] })
    expect(plan('resume', ['a', 'b', 'c'], { commit: OTHER }).problems).not.toEqual([])
  })

  it('a refusal says which situation the release is in', () => {
    expect(text('publish', ['b'])).toContain(`stopped halfway from this commit. Start it again with mode resume`)
    for (const mode of ['publish', 'resume']) {
      expect(text(mode, ['b'], { commit: OTHER })).toContain(`stopped halfway from ${OTHER}. Only that commit can complete it`)
      expect(text(mode, ['b'], { commit: OTHER })).toContain('the owner decides')
      expect(text(mode, ['b'], { commit: null })).toContain('do not all name one commit')
    }
    expect(text('publish', ['a', 'b', 'c'])).toContain(`complete release from ${SHA}`)
  })

  it('never moves latest backwards, knows its modes, and refuses a package npm has never seen', () => {
    expect(text('resume', ['b'], { latest: '2026.12.22' })).toContain('backwards')
    expect(plan('force', []).problems).toHaveLength(1)
    expect(text('publish', [], { known: false })).toContain('npm does not know a, b, c')
    expect(text('resume', ['b'], { known: false })).toContain('npm does not know a, c')
  })

  it('pub.dev stops a first publish, not a resumed one', () => {
    const states = [state('a', { used: true }), state('b')]
    expect(planPublish({ version: V, sha: SHA, mode: 'resume', states, flutter: [V] }).problems).toEqual([])
    expect(planPublish({ version: V, sha: SHA, mode: 'publish', states: [state('b')], flutter: [V] }).problems).toHaveLength(1)
  })
})

describe('the last word of a run', () => {
  it('says complete only when every package answers', () => {
    expect(closingReport(V, SHA, ['a', 'b'], [])).toContain(`git tag v${V} ${SHA}`)
    const open = closingReport(V, SHA, ['a', 'b'], ['b'])
    expect(open).toContain('does not show')
    expect(open).toContain('b')
    expect(open).not.toMatch(/git tag|is on npm|complete/)
  })
})

// The shape npm answered for @ispa-tech/element-core 2026.12.19 on 2026-12-28.
const provenance = (commit, repository = 'iSPA-tech/ispa-element') => {
  const resolvedDependencies = [{ uri: `git+https://github.com/${repository}@refs/heads/v2`, digest: { gitCommit: commit } }]
  const payload = Buffer.from(JSON.stringify({ predicate: { buildDefinition: { resolvedDependencies } } })).toString('base64')
  return {
    attestations: [
      { predicateType: 'https://github.com/npm/attestation/tree/main/specs/publish/v0.1', bundle: {} },
      { predicateType: 'https://slsa.dev/provenance/v1', bundle: { dsseEnvelope: { payload } } },
    ],
  }
}

/** npm has `version` of the packages, built from `commit`. */
function onNpm(names, commit, version = V) {
  for (const name of names) {
    const at = `/${name.replace('/', '%2f')}`
    const entry = { dist: { attestations: { url: `${process.env.GITHUB_API_URL}/from/${commit}` } } }
    answers[at] = { 'dist-tags': { latest: version }, versions: { [version]: entry } }
    answers[`${at}/${version}`] = entry
  }
  answers[`/from/${commit}`] = provenance(commit)
}

describe('the commit of a published version', () => {
  it('is read from the provenance', async () => {
    expect(commitOfProvenance(provenance(SHA))).toBe(SHA)
    expect(commitOfProvenance(provenance(SHA, 'someone/else'))).toBe(null)
    expect(commitOfProvenance(null)).toBe(null)
    onNpm(['@s/a'], OTHER)
    expect(await npmStates(['@s/a', '@s/b'], V)).toMatchObject([{ used: true, commit: OTHER }, { used: false, known: false, commit: null }])
  })
})

// The commands themselves, in a copy of the scripts inside a small repository.
describe('the commands', () => {
  const NAMES = ['@ispa-tech/element-core', '@ispa-tech/element-vue']
  function repository(change) {
    const made = tree(change)
    for (const file of ['lib', 'release-guard.mjs', 'publish.mjs'])
      cpSync(path.resolve(import.meta.dirname, '..', file), path.join(made.root, 'scripts', file), { recursive: true })
    made.git('add', '.')
    made.git('commit', '-qm', 'scripts')
    const command = (script, ...args) =>
      new Promise((done) =>
        execFile('node', [path.join(made.root, 'scripts', script), ...args], { env: { ...process.env, GITHUB_REF: 'refs/heads/v2' } }, (error, out, err) =>
          done({ status: error?.code ?? 0, output: out + err }),
        ),
      )
    return { ...made, command, head: () => made.git('rev-parse', 'HEAD') }
  }
  const passed = (sha) => {
    answers['/repos/o/r/actions/workflows/integrate.yml/runs'] = {
      workflow_runs: [{ id: 7, head_sha: sha, event: 'push', head_branch: 'v2', path: INTEGRATION.path }],
    }
    answers['/repos/o/r/actions/runs/7/jobs'] = { jobs: [{ name: 'verify / verify', head_sha: sha, conclusion: 'success' }] }
  }
  beforeEach(() => {
    answers['/pub/packages/ispa_element'] = { versions: [{ version: '2026.12.20' }] }
    onNpm(NAMES, OTHER, '2026.12.19')
  })

  it('tag: takes the commit npm names, and refuses a later one with other Blade code', async () => {
    const { root, git, command, head } = repository()
    const released = head()
    onNpm(NAMES, released)
    passed(released)
    expect(await command('release-guard.mjs', 'tag', '--tag', `v${V}`, '--sha', released)).toMatchObject({ status: 0 })

    mkdirSync(path.join(root, 'packages/blade'))
    writeFileSync(path.join(root, 'packages/blade/button.php'), 'changed')
    git('add', '.')
    git('commit', '-qm', 'later')
    passed(head())
    const later = await command('release-guard.mjs', 'tag', '--tag', `v${V}`, '--sha', head())
    expect(later.output).toContain(`was built from ${released}`)
    expect(later.status).toBe(1)
  })

  it('release: a later commit with a new changeset may take the number while npm has nothing of it, and only then', async () => {
    const { root, git, command, head } = repository()
    const first = head()
    writeFileSync(path.join(root, '.changeset/later.md'), 'x')
    git('add', '.')
    git('commit', '-qm', 'later')
    passed(head())
    const release = (mode) => command('release-guard.mjs', 'release', '--version', V, '--sha', head(), '--mode', mode)

    const free = await release('publish')
    expect(free).toMatchObject({ status: 0 })
    expect(free.output).toContain('later.md')

    onNpm(NAMES.slice(0, 1), first)
    for (const mode of ['publish', 'resume']) {
      const refused = await release(mode)
      expect(refused.status).toBe(1)
      expect(refused.output).toContain(`stopped halfway from ${first}`)
    }
    git('checkout', '-q', first)
    passed(first)
    expect(await release('resume')).toMatchObject({ status: 0 })
  })

  // A new year, so that every part of the number changes.
  it('version: the agent plugins get the number of the packages', async () => {
    const next = '2027.1.1'
    const { root } = tree((files) => {
      files['packages/contracts/package.json'] = { name: '@ispa-tech/element-contracts', version: V }
      files['packages/contracts/CHANGELOG.md'] = `# contracts\n\n## ${V}\n`
      files['packages/flutter/CHANGELOG.md'] = '# Changelog\n'
    })
    const repo = path.resolve(import.meta.dirname, '../..')
    for (const file of ['scripts/lib', 'scripts/release-calver.mjs', 'agent-skills/build.mjs', 'agent-skills/shared'])
      cpSync(path.join(repo, file), path.join(root, file), { recursive: true })
    // `changeset version` has nothing to consume here; a pnpm that does nothing stands in for it.
    mkdirSync(path.join(root, 'bin'))
    writeFileSync(path.join(root, 'bin/pnpm'), '#!/bin/sh\n', { mode: 0o755 })
    for (const name of [...NAMES, '@ispa-tech/element-contracts']) onNpm([name], OTHER, '2026.12.19')

    const run = await new Promise((done) =>
      execFile('node', [path.join(root, 'scripts/release-calver.mjs'), next], { env: { ...process.env, PATH: `${path.join(root, 'bin')}${path.delimiter}${process.env.PATH}` } }, (error, out, err) =>
        done({ status: error?.code ?? 0, output: out + err }),
      ),
    )
    expect(run.output).not.toContain('not complete')
    expect(run.status).toBe(0)
    const read = (file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'))
    expect(read('packages/contracts/package.json').version).toBe(next)
    expect(read('agent-skills/claude/ispa-element/.claude-plugin/plugin.json').version).toBe(next)
    expect(read('agent-skills/codex/ispa-element/.codex-plugin/plugin.json').version).toBe(next)
    // The marketplaces carry no number of their own: the tools take it from the plugin manifest.
    for (const file of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) expect(read(file).plugins[0]).not.toHaveProperty('version')
  })

  // `$` followed by a backtick or a quote is a pattern of String.replace: a price in a changeset once pulled the whole file into its line.
  it('version: a changelog keeps a dollar sign before a backtick', async () => {
    const next = '2027.1.1'
    const line = "- abc: The unit stands before the figure: `$5`, no longer `5 $`. It said $' and $& before.\n"
    const { root } = tree((files) => {
      files['packages/contracts/package.json'] = { name: '@ispa-tech/element-contracts', version: V }
      files['packages/contracts/CHANGELOG.md'] = `# contracts\n\n## ${V}\n\nOlder.\n`
      files['packages/flutter/CHANGELOG.md'] = '# Changelog\n'
    })
    const repo = path.resolve(import.meta.dirname, '../..')
    for (const file of ['scripts/lib', 'scripts/release-calver.mjs', 'agent-skills/build.mjs', 'agent-skills/shared'])
      cpSync(path.join(repo, file), path.join(root, file), { recursive: true })
    // In the place of `changeset version`: one package gets a semver number and its entry.
    const bumped = { 'package.json': JSON.stringify({ name: '@ispa-tech/element-contracts', version: '2026.12.99' }), 'CHANGELOG.md': `# contracts\n\n## 2026.12.99\n\n${line}\n## ${V}\n\nOlder.\n` }
    mkdirSync(path.join(root, 'bin/new'), { recursive: true })
    for (const [name, text] of Object.entries(bumped)) writeFileSync(path.join(root, 'bin/new', name), text)
    writeFileSync(path.join(root, 'bin/pnpm'), '#!/bin/sh\ncp bin/new/* packages/contracts/\n', { mode: 0o755 })
    for (const name of [...NAMES, '@ispa-tech/element-contracts']) onNpm([name], OTHER, '2026.12.19')

    await new Promise((done) =>
      execFile('node', [path.join(root, 'scripts/release-calver.mjs'), next], { env: { ...process.env, PATH: `${path.join(root, 'bin')}${path.delimiter}${process.env.PATH}` } }, done),
    )
    expect(readFileSync(path.join(root, 'packages/contracts/CHANGELOG.md'), 'utf8')).toBe(`# contracts\n\n## ${next}\n\n${line}\n## ${V}\n\nOlder.\n`)
  })

  it('publish: looks into the packed files again', async () => {
    const { root, command, head } = repository()
    const dir = path.join(root, 'out')
    const packages = NAMES.map((name, index) => {
      const from = path.join(root, `pack-${index}`)
      mkdirSync(path.join(from, 'package'), { recursive: true })
      const pins = index ? { dependencies: { [NAMES[0]]: `^${V}` } } : {}
      writeFileSync(path.join(from, 'package/package.json'), JSON.stringify({ name, version: V, ...pins }))
      mkdirSync(dir, { recursive: true })
      const file = `${index}.tgz`
      execFileSync('tar', ['-czf', path.join(dir, file), '-C', from, 'package/package.json'])
      return { name, file, integrity: integrityOf(path.join(dir, file)) }
    })
    writeFileSync(path.join(dir, 'release.json'), JSON.stringify({ version: V, sha: head(), packages }))
    const { status, output } = await command('publish.mjs', 'publish', '--version', V, '--sha', head(), '--dir', dir)
    expect(output).toContain('which is not exact')
    expect(status).toBe(1)
  })
})
