/** Where a select asks a server, and how it reads the answer. All of it comes from the props of the Blade component. */
export type RemoteOptions = {
  url: string
  /** The query parameter of the typed text. */
  param: string
  /** No request below this many characters; 0 lists the first options when the list opens. */
  min: number
  /** Milliseconds without a key before the text is asked for. */
  wait: number
  /** Paths in the answer: `value`, `label` and `description` of an item, `items` the list, `next` the address of the next page. */
  map: Partial<Record<'value' | 'label' | 'description' | 'disabled' | 'items' | 'next', string>>
  texts: { loading: string; error: string; short: string }
}
export type RemoteItem = { value: string; label: string; description: string; disabled: boolean }
/** `ready` also when nothing was found; `short`: the text has too few characters. */
export type RemoteState = 'idle' | 'loading' | 'more' | 'ready' | 'short' | 'failed' | 'failed-more'

const get = (from: unknown, path: string | undefined) =>
  path?.split('.').reduce<unknown>((one, key) => (one !== null && typeof one === 'object' ? (one as Record<string, unknown>)[key] : undefined), from)
const text = (value: unknown) => (value === null || value === undefined || typeof value === 'object' ? '' : String(value))

/**
 * The requests of one select. Only the newest one counts: an older one is cancelled, and when the server or a proxy answers it all the same, the
 * answer is dropped. `changed` runs when the state or the items are others.
 */
export function createRemote(options: RemoteOptions, address: () => string, changed: () => void) {
  let state: RemoteState = 'idle'
  let items: RemoteItem[] = []
  /** The text and the address that `items` answer. */
  let answers: string | null = null
  let wanted = ''
  let next: string | null = null
  let running: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const keyOf = (query: string) => `${address()}\n${query}`
  const to = (now: RemoteState) => {
    state = now
    changed()
  }
  const stop = () => {
    clearTimeout(timer)
    running?.abort()
    running = undefined
  }

  function read(answer: unknown): RemoteItem[] {
    // A list, or a page of Laravel: `{ data: [...] }`.
    const list = options.map.items ? get(answer, options.map.items) : Array.isArray(answer) ? answer : get(answer, 'data')
    if (!Array.isArray(list)) throw new TypeError('ispaSelect: the answer has no list of options')
    return list.flatMap((item: unknown) => {
      const plain = item === null || typeof item !== 'object'
      const value = text(plain ? item : get(item, options.map.value ?? 'value'))
      if (value === '') return []
      const label = plain ? value : text(get(item, options.map.label ?? 'label'))
      return [{ value, label: label || value, description: plain ? '' : text(get(item, options.map.description ?? 'description')), disabled: !plain && get(item, options.map.disabled ?? 'disabled') === true }]
    })
  }

  async function request(query: string, more: boolean) {
    stop()
    const own = (running = new AbortController())
    const key = keyOf(query)
    const url = new URL(address(), document.baseURI)
    url.searchParams.set(options.param, query)
    // Only the parameters of the next page: behind a proxy its address can have another scheme or host, and it often lacks the text.
    if (more && next) {
      const given = [...new URL(next, url).searchParams].filter(([name]) => name !== options.param)
      // A name can stand there several times.
      for (const [name] of given) url.searchParams.delete(name)
      for (const [name, value] of given) url.searchParams.append(name, value)
    }
    to(more ? 'more' : 'loading')
    try {
      const response = await fetch(url, { signal: own.signal, headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
      if (!response.ok) throw new Error(`ispaSelect: the server answered ${response.status}`)
      const answer: unknown = await response.json()
      if (own.signal.aborted) return
      const found = read(answer)
      const known = new Set(more ? items.map((item) => item.value) : [])
      const fresh = found.filter((item) => !known.has(item.value) && known.add(item.value))
      items = more ? [...items, ...fresh] : fresh
      const following = options.map.next ? get(answer, options.map.next) : (get(answer, 'next_page_url') ?? get(answer, 'links.next'))
      // A page without anything new would be asked for again and again.
      next = typeof following === 'string' && following && fresh.length ? following : null
      answers = key
      running = undefined
      to('ready')
    } catch (error) {
      if (own.signal.aborted) return
      running = undefined
      if (!more) {
        items = []
        answers = null
        next = null
      }
      // The person sees that it failed. An answer that has no options is a mistake of the page, and its author has to know why.
      if (error instanceof TypeError && error.message.startsWith('ispaSelect')) console.warn(error.message)
      to(more ? 'failed-more' : 'failed')
    }
  }

  return {
    get state() {
      return state
    },
    get items() {
      return items
    },
    /** The items are for the text that stands in the field. */
    fits: () => answers !== null && answers === keyOf(wanted) && state !== 'loading' && state !== 'short',
    /** There is another page. */
    get further() {
      return next !== null
    },
    /** The options for a text. `now` skips the wait, as when the list opens. */
    ask(query: string, now = false) {
      wanted = query
      // Listed already, also when the text was corrected before the next request went out.
      if (answers === keyOf(query)) {
        if (state === 'ready' || state === 'more' || state === 'failed-more') return
        stop()
        return to('ready')
      }
      stop()
      if (query.length < options.min) {
        items = []
        answers = null
        next = null
        return to('short')
      }
      if (now || !options.wait) return void request(query, false)
      to('loading')
      timer = setTimeout(() => void request(query, false), options.wait)
    },
    more() {
      if (next && state === 'ready' && answers === keyOf(wanted)) void request(wanted, true)
    },
    retry() {
      if (state === 'failed') void request(wanted, false)
      else if (state === 'failed-more') void request(wanted, true)
    },
    stop() {
      stop()
      if (state === 'loading' || state === 'more') state = answers === null ? 'idle' : 'ready'
    },
  }
}
