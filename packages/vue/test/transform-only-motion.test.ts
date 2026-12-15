import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// The expressive layer animates only opacity, translate, scale and rotate. These components used to move a size;
// their sources (Vue and Blade) must not bring a `width` or `height` transition back.
const SOURCES = [
  '../src/components/i-progress.vue',
  '../src/components/i-segmented.vue',
  '../src/components/i-pricing-toggle.vue',
  '../src/components/i-upload.vue',
  '../../blade/resources/views/components/progress.blade.php',
  '../../blade/resources/views/components/segmented.blade.php',
  '../../blade/resources/views/components/pricing-toggle.blade.php',
  '../../blade/resources/views/components/upload.blade.php',
]

describe('transform-only motion', () => {
  it.each(SOURCES)('%s transitions no width or height', (file) => {
    const source = readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8')
    expect(source.match(/transition-\[[^\]]*\b(width|height)\b[^\]]*\]/g)).toBeNull()
  })
})
