import { describe, expect, it } from 'vitest'
import { extractClasses } from '../scripts/classes-plugin.ts'

describe('extractClasses', () => {
  it('returns sorted unique class strings, one per entry', () => {
    const a = '<template><div class="flex gap-2"><span class="b a" /><i :class="x" class="b a"/></div></template>'
    expect(extractClasses([a, '<template><p class="z"/></template>'])).toEqual(['b a', 'flex gap-2', 'z'])
  })

  it('is empty for no sources', () => {
    expect(extractClasses([])).toEqual([])
  })
})
