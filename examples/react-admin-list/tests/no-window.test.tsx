// @vitest-environment node
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { useReactRouterSource } from '../routed/react-router-source'
import { useUrlQuery } from '../src/blocks/use-list-query'
import type { UrlSource } from '../src/blocks/url-source'

// Not a proof of server rendering for the whole screen: only that these files load and the query can be made without a browser.
function Page({ source }: { source?: UrlSource }) {
  const { query } = useUrlQuery({
    read: (search) => ({ q: new URLSearchParams(search).get('q') ?? '', page: 1 }),
    write: (_, next) => (next.q ? `?q=${next.q}` : ''),
    cleared: { q: '' },
    source,
  })
  return <p>{query.q || 'empty'}</p>
}
const Routed = () => <Page source={useReactRouterSource()} />

describe('without a window', () => {
  it('has none', () => expect(typeof window).toBe('undefined'))

  it('the default source has an empty query', () => expect(renderToString(<Page />)).toBe('<p>empty</p>'))

  it('a source of the server gives the query of the request', () => {
    expect(renderToString(<Page source={{ read: () => '?q=asked', write: vi.fn(), subscribe: () => () => {} }} />)).toBe('<p>asked</p>')
  })

  it('React Router with a memory history gives the query of its route', () => {
    const page = (
      <MemoryRouter initialEntries={['/?q=routed']}>
        <Routed />
      </MemoryRouter>
    )
    expect(renderToString(page)).toBe('<p>routed</p>')
  })
})
