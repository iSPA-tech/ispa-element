// The fake data layer and the browser tests are shared by copy with the other reference application.
import { expect, test } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const here = join(import.meta.dirname, '..')
const other = join(here, '..', 'admin-reference-react')

for (const file of ['src/domain.ts', 'src/fake-api.ts', 'e2e/app.e2e.ts']) {
  test(`${file} is the same in both applications`, () => {
    test.skip(!existsSync(join(other, file)), 'The other application is not beside this one.')
    expect(readFileSync(join(here, file), 'utf8')).toBe(readFileSync(join(other, file), 'utf8'))
  })
}
