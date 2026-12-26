import { pages } from '../example/src/pages'
import { expectAccessible } from './harness'

// Every example of the example app, in light and in dark.
describe.each(Object.entries(pages).filter(([, entries]) => entries.length))('%s', (_, entries) => {
  it.each(entries.map((entry) => [entry.name, entry] as const))('%s', async (_name, { render: Example }) => {
    await expectAccessible(<Example />)
  })
})
