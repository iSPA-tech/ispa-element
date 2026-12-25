import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadContract, renderHeader } from '../src/index.ts'

const fixtures = fileURLToPath(new URL('../fixtures', import.meta.url))

describe('renderHeader', () => {
  it('is stable', () => {
    expect(renderHeader(loadContract('valid', fixtures))).toMatchInlineSnapshot(`
      "<!--
        What it does: A fixture control that toggles a value.
        How to use it: props modelValue, size; slots default; events update:modelValue.
        Footprint: fixed, min-width 2.5rem, height 1.5rem.
        Needs: box.
        Docs: https://element.ispa.tech/components/fixture
      -->"
    `)
  })
})
