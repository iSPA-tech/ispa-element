// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { vueRouterSource } from '../routed/vue-router-source'
import { useUrlQuery } from '../src/blocks/use-list-query'
import type { UrlSource } from '../src/blocks/url-source'

// Not a proof of server rendering for the whole screen: only that these files load and the query can be made without a browser.
const page = (source?: UrlSource) =>
  createSSRApp({
    setup() {
      const { query } = useUrlQuery({
        read: (search) => ({ q: new URLSearchParams(search).get('q') ?? '', page: 1 }),
        write: (_, next) => (next.q ? `?q=${next.q}` : ''),
        cleared: { q: '' },
        source,
      })
      return () => h('p', `q=${query.value.q}`)
    },
  })

describe('without a window', () => {
  it('has none', () => expect(typeof window).toBe('undefined'))

  it('the default source has an empty query', async () => {
    expect(await renderToString(page())).toBe('<p>q=</p>')
  })

  it('a source of the server gives the query of the request', async () => {
    const write = vi.fn()
    expect(await renderToString(page({ read: () => '?q=asked', write, subscribe: () => () => {} }))).toBe('<p>q=asked</p>')
  })

  it('Vue Router with a memory history gives the query of its route', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] })
    await router.push('/?q=routed')
    expect(await renderToString(page(vueRouterSource(router)))).toBe('<p>q=routed</p>')
  })
})
