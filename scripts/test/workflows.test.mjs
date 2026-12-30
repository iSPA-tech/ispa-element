// What the workflow files promise, read from the files: a change that breaks a promise of the release fails here, on the pull request.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { INTEGRATION, MAIN } from '../lib/release.mjs'

const dir = path.resolve(import.meta.dirname, '../../.github/workflows')
const text = Object.fromEntries(readdirSync(dir).map((file) => [file, readFileSync(path.join(dir, file), 'utf8')]))
const flows = Object.fromEntries(Object.entries(text).map(([file, source]) => [file, parse(source)]))
const steps = (job) => job.steps ?? []
const allJobs = Object.entries(flows).flatMap(([file, flow]) => Object.entries(flow.jobs).map(([id, job]) => ({ file, id, job })))

describe('release.yml', () => {
  const release = flows['release.yml']

  it('starts by hand only, with the number, the commit and the mode', () => {
    expect(Object.keys(release.on)).toEqual(['workflow_dispatch'])
    const { version, sha, mode } = release.on.workflow_dispatch.inputs
    expect([version.required, sha.required, mode.required]).toEqual([true, true, true])
    expect(mode).toMatchObject({ options: ['publish', 'resume'], default: 'publish' })
  })

  it('never runs twice at once', () => {
    expect(release.concurrency).toEqual({ group: 'release', 'cancel-in-progress': false })
  })

  it('asks the guard before it installs, and publishes only after that job', () => {
    const { prepare, publish } = release.jobs
    const runs = steps(prepare).map(({ run }) => run ?? '')
    expect(runs.findIndex((run) => run.includes('release-guard.mjs release'))).toBeGreaterThan(-1)
    expect(runs.findIndex((run) => run.includes('release-guard.mjs release'))).toBeLessThan(runs.findIndex((run) => run.includes('pnpm install')))
    expect(publish.needs).toBe('prepare')
    for (const job of [prepare, publish]) {
      expect(job.if).toBeUndefined()
      expect(steps(job).some((step) => step['continue-on-error'])).toBe(false)
      // The commit of the run, never one named by an input.
      for (const step of steps(job)) if (step.uses?.startsWith('actions/checkout')) expect(step.with).toBeUndefined()
    }
  })

  it('gives the right to publish to one job, which runs no foreign code and names no environment', () => {
    expect(release.permissions).toEqual({ contents: 'read' })
    expect(release.jobs.prepare.permissions).toEqual({ contents: 'read', actions: 'read' })
    expect(release.jobs.publish.permissions).toEqual({ contents: 'read', 'id-token': 'write' })
    expect(release.jobs.publish.environment).toBeUndefined()
    expect(steps(release.jobs.publish).some(({ run }) => /pnpm|npm (ci|install)/.test(run ?? ''))).toBe(false)
  })

  it('takes the actions by commit and no cache that another run filled', () => {
    for (const job of Object.values(release.jobs))
      for (const { uses, with: options } of steps(job).filter(({ uses }) => uses)) {
        expect(uses).toMatch(/@[0-9a-f]{40}$/)
        expect(options ?? {}).not.toHaveProperty('cache')
      }
  })

  it('does not write an input into a shell command', () => {
    for (const { job } of allJobs) for (const { run } of steps(job)) expect(run ?? '').not.toMatch(/\$\{\{\s*(inputs|github\.event)/)
  })
})

// The rights a job gets: its own, or those of the file.
const rights = (flow, job) => job.permissions ?? flow.permissions
const LEVEL = { none: 0, read: 1, write: 2 }

describe('every workflow', () => {
  // Without the key a workflow gets the default of the repository, which may write and so may start release.yml.
  it.each(Object.entries(flows))('%s names its rights, and none to write for the whole file', (_, flow) => {
    expect(flow.permissions).toBeTypeOf('object')
    expect(Object.values(flow.permissions)).not.toContain('write')
  })

  it('no job that runs foreign code may write', () => {
    for (const { file, id, job } of allJobs)
      if (steps(job).some(({ run }) => /(pnpm|npm|composer) (ci|install)/.test(run ?? '')))
        expect(Object.values(rights(flows[file], job)), `${file} ${id}`).not.toContain('write')
  })

  it('a called workflow asks for no more than its caller gives; GitHub refuses the whole run otherwise', () => {
    for (const { file, id, job } of allJobs.filter(({ job }) => job.uses)) {
      const given = rights(flows[file], job)
      const called = flows[path.basename(job.uses)]
      for (const inner of Object.values(called.jobs))
        for (const [scope, level] of Object.entries(rights(called, inner)))
          expect(LEVEL[given[scope] ?? 'none'], `${file} ${id}: ${scope}`).toBeGreaterThanOrEqual(LEVEL[level])
    }
  })

  it('only release.yml publishes packages, and Changesets never versions or publishes in one', () => {
    for (const { file, job } of allJobs)
      for (const { uses = '', run = '' } of steps(job)) {
        expect(uses).not.toContain('changesets/action')
        expect(run).not.toMatch(/changeset (version|publish)/)
        if (file !== 'release.yml') expect(run).not.toMatch(/publish\.mjs|(npm|pnpm)( -r)? publish/)
      }
  })

  it('a push to v2 starts integrate.yml and nothing else', () => {
    const started = Object.entries(flows).filter(([, { on }]) => on?.push?.branches?.includes('v2') || (on?.push && !on.push.branches && !on.push.tags))
    expect(started.map(([file]) => file)).toEqual(['integrate.yml'])
  })
})

describe('the checks', () => {
  it('a pull request gets a check named exactly "verify"', () => {
    const ci = flows['ci.yml']
    expect('pull_request' in ci.on).toBe(true)
    expect(ci.on.pull_request).toBeNull()
    expect(ci.jobs.verify).not.toHaveProperty('name')
    expect(MAIN).toEqual({ path: '.github/workflows/ci.yml', branch: 'main', job: 'verify' })
    expect(ci.on.push.branches).toEqual(['main'])
  })

  it('"verify" passes only when every other job passed, and is never skipped', () => {
    const { verify, ...others } = flows['ci.yml'].jobs
    expect(verify.needs).toEqual(Object.keys(others))
    // GitHub skips a job whose needs failed, and branch protection takes a skipped check for a passed one.
    expect(verify.if).toBe('always()')
    const [step, ...more] = verify.steps
    expect(more).toEqual([])
    expect(step.env).toEqual({ RESULTS: "${{ join(needs.*.result, ' ') }}" })
    expect(step.run).toContain(`test "$RESULTS" = "${Object.keys(others).map(() => 'success').join(' ')}"`)
    for (const [id, job] of Object.entries(others)) {
      expect(job, id).not.toHaveProperty('if')
      expect(job, id).not.toHaveProperty('needs')
      expect(job, id).not.toHaveProperty('continue-on-error')
      // Only the second run of failed cases, which starts after the job is red.
      for (const step of steps(job)) if ('continue-on-error' in step) expect(step.if).toMatch(/^failure\(\) && /)
    }
  })

  it('runs every check, and every part of each gate', () => {
    const { checks, unit, gate } = flows['ci.yml'].jobs
    const runs = [...steps(checks), ...steps(unit)].map(({ run }) => run)
    for (const run of ['pnpm lint', 'node scripts/native.mjs --check', 'pnpm registry:check', 'pnpm registry:verify', 'pnpm skills:test', 'pnpm --filter @ispa-tech/element-react-native test', 'composer test', 'pnpm test'])
      expect(runs).toContain(run)
    // The Blade package is tested on the newest Laravel and on the oldest one it allows.
    const oldest = runs.findIndex((run) => run?.includes('--with "orchestra/testbench:^10.0"'))
    expect(runs.indexOf('composer test')).toBeLessThan(oldest)
    expect(runs.lastIndexOf('composer test')).toBeGreaterThan(oldest)
    expect(steps(gate).find(({ id }) => id === 'gate').run).toBe('pnpm ${{ matrix.script }} --fully-parallel --shard=${{ matrix.part }}')
    const parts = {}
    for (const { adapter, script, part } of gate.strategy.matrix.include) {
      expect(script).toBe(adapter === 'vue' ? 'gate' : `gate:${adapter}`)
      ;(parts[adapter] ??= []).push(part)
    }
    expect(Object.keys(parts)).toEqual(['vue', 'react', 'blade', 'html', 'svelte', 'behaviour', 'forced-colors', 'stacked-modal', 'data-integrity', 'blade-forms'])
    for (const [adapter, list] of Object.entries(parts)) expect(list, adapter).toEqual(list.map((_, i) => `${i + 1}/${list.length}`))
  })

  it('a new push ends the run of a pull request, and never one of v2 or main', () => {
    expect(flows['ci.yml'].concurrency).toEqual({ group: "ci-${{ github.event_name == 'pull_request' && github.ref || github.run_id }}", 'cancel-in-progress': true })
  })

  it('the guard looks for the job that integrate.yml really has', () => {
    const { verify } = flows['integrate.yml'].jobs
    expect(verify).toEqual({ uses: './.github/workflows/ci.yml' })
    expect(INTEGRATION).toEqual({ path: '.github/workflows/integrate.yml', branch: 'v2', job: 'verify / verify' })
    // A cancelled run would leave a commit of v2 without an answer.
    expect(flows['integrate.yml'].concurrency).toBeUndefined()
  })
})

describe('the public outputs', () => {
  const outputs = { examples: 'examples-pages.yml', blade: 'split-blade.yml' }

  it.each(Object.entries(outputs))('%s follows v2 only after verify', (id, file) => {
    const job = flows['integrate.yml'].jobs[id]
    expect(job.uses).toBe(`./.github/workflows/${file}`)
    expect(job.needs).toBe('verify')
    expect(job.if).toBeUndefined()
    expect('workflow_call' in flows[file].on).toBe(true)
    expect(flows[file].on.push?.branches).toBeUndefined()
  })

  it('the examples site asks for the checks when a person starts it', () => {
    const { on, jobs } = flows['examples-pages.yml']
    expect(Object.keys(on)).toEqual(['workflow_call', 'workflow_dispatch'])
    const check = steps(jobs.allow).find(({ run }) => run?.includes('release-guard.mjs checks'))
    expect(check.if).toBe("github.event_name == 'workflow_dispatch'")
    expect(jobs.build).toMatchObject({ needs: 'allow', if: "needs.allow.outputs.newest == 'true'" })
    expect(jobs.deploy.needs).toBe('build')
  })

  it('a tag reaches the Blade mirror only after the guard', () => {
    const { on, jobs } = flows['split-blade.yml']
    expect(on.push).toEqual({ tags: ['v*'] })
    const names = steps(jobs.split).map((step) => step.run ?? '')
    const guard = names.findIndex((run) => run.includes('release-guard.mjs tag'))
    expect(steps(jobs.split)[guard].if).toBe("github.ref_type == 'tag'")
    expect(guard).toBeLessThan(names.findIndex((run) => run.includes('git push')))
  })
})
