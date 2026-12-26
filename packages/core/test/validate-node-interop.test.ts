import { expect, it, vi } from 'vitest'

// What Node gives for `import Schema from 'async-validator'`: the CommonJS module object, with the class under `default`.
vi.mock('async-validator', async (original) => {
  const real = await original<{ default: unknown }>()
  return { default: { default: real.default } }
})

it('validates when Node loads the CommonJS build of async-validator', async () => {
  const { validateValue } = await import('../src/validate.ts')
  await expect(validateValue('', [{ required: true }], { label: 'Email' })).resolves.toEqual({ errors: ['Please enter Email'], warnings: [] })
  await expect(validateValue('a@example.test', [{ type: 'email' }])).resolves.toEqual({ errors: [], warnings: [] })
})
