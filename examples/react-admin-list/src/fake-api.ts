import { FieldError, type Filters, type ListQuery, type ListResult, type Person, type Role, type Status } from './types'

export type SimulateMode = 'normal' | 'slow' | 'fail' | 'fail-save' | 'empty'

export const PAGE_SIZE = 10

// Invented, fixed sample data. Every address is under the reserved example.test domain.
const FIRST = ['Alder', 'Briar', 'Cobalt', 'Dune', 'Ember', 'Fern', 'Garnet', 'Harbor']
const LAST = ['Sample', 'Testfield', 'Mockridge', 'Placeholder', 'Demoford', 'Fixture']
const ROLES: Role[] = ['admin', 'editor', 'viewer', 'viewer']
const STATUSES: Status[] = ['active', 'active', 'invited', 'active', 'suspended']

export function samplePeople(): Person[] {
  return Array.from({ length: 48 }, (_, i) => {
    const first = FIRST[i % FIRST.length]!
    const last = LAST[Math.floor(i / FIRST.length)]!
    return {
      id: `p${i + 1}`,
      name: `${first} ${last}`,
      email: `${first}.${last}@example.test`.toLowerCase(),
      role: ROLES[i % ROLES.length]!,
      status: STATUSES[i % STATUSES.length]!,
      joined: `2026-${String((i % 11) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    }
  })
}

export function matches(person: Person, filters: Filters): boolean {
  const q = filters.q.trim().toLowerCase()
  return (!q || person.name.toLowerCase().includes(q)) && (!filters.status || person.status === filters.status)
}

/** The simulate choice as a small store: the screen subscribes to it, and the browser tests read `value`. */
function createMode() {
  let current: SimulateMode = 'normal'
  const listeners = new Set<() => void>()
  return {
    get value() {
      return current
    },
    set value(next: SimulateMode) {
      current = next
      listeners.forEach((listener) => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

export function createFakeApi(options: { delay?: number; slowDelay?: number } = {}) {
  const people = samplePeople()
  const mode = createMode()

  /** Waits like a network call, then fails if the simulate control asks for it. */
  async function request(kind: 'read' | 'save', signal?: AbortSignal) {
    const current = mode.value
    // A failure happens once. The control goes back to normal as soon as the failing request starts.
    const fails = current === 'fail' || (current === 'fail-save' && kind === 'save')
    if (fails) mode.value = 'normal'
    const delay = current === 'slow' ? (options.slowDelay ?? 2000) : (options.delay ?? 250)
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, delay)
      signal?.addEventListener('abort', () => {
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      })
    })
    if (fails) throw new Error('Simulated lost connection')
  }

  /** Every list request so far. The browser tests count them. */
  const listCalls: ListQuery[] = []

  return {
    mode,
    listCalls,
    async list(query: ListQuery, signal?: AbortSignal): Promise<ListResult> {
      listCalls.push({ ...query })
      await request('read', signal)
      if (mode.value === 'empty') return { rows: [], total: 0 }
      const found = people.filter((p) => matches(p, query))
      const start = (query.page - 1) * PAGE_SIZE
      return { rows: found.slice(start, start + PAGE_SIZE).map((p) => ({ ...p })), total: found.length }
    },
    async get(id: string, signal?: AbortSignal): Promise<Person> {
      await request('read', signal)
      const person = people.find((p) => p.id === id)
      if (!person) throw new Error('Not found')
      return { ...person }
    },
    async save(next: Person): Promise<Person> {
      await request('save')
      const email = next.email.trim().toLowerCase()
      if (people.some((p) => p.id !== next.id && p.email === email)) throw new FieldError({ email: 'emailTaken' })
      const index = people.findIndex((p) => p.id === next.id)
      if (index < 0) throw new Error('Not found')
      people[index] = { ...next, name: next.name.trim(), email }
      return { ...people[index]! }
    },
  }
}

export type FakeApi = ReturnType<typeof createFakeApi>
