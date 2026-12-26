import type { ComponentType } from 'react'
import { expectAccessible } from './harness'

// The package has no types of Node, and this test needs only these two.
declare const __dirname: string
const { readdirSync } = require('fs') as { readdirSync: (path: string) => string[] }

// The code samples of the documentation site, one file for each component, in light and in dark.
const folder = `${__dirname}/../example/src/examples`
const files = readdirSync(folder).sort()

const ids = `action-bar alert attention-strip avatar-group avatar badge-count badge breadcrumb button card checkbox-group checkbox
  chip-group collapse copy-button count countdown date-picker descriptions divider drawer editable-text empty form-item icon input-number
  input lightbox modal pagination popconfirm popover progress qr-code radio-group range-picker rate rating-summary read-more
  result segmented select skeleton slider spin stat-strip stat-tile statistic steps switch table tabs tag textarea time-picker
  time-range-picker timeline toast toggle-button tooltip tree usage-meter`

it('has a sample for every component', () => {
  expect(files).toEqual(ids.split(/\s+/).map((id) => `${id}.tsx`).sort())
})

it.each(files)('%s', async (file: string) => {
  const Example: ComponentType = require(`${folder}/${file}`).default
  await expectAccessible(<Example />)
})
