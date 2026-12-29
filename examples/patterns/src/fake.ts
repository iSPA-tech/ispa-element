// An in-memory backend with switches for the tests: `window.fake.fail`, `.delay` and `.calls`.
export type Person = { id: number; name: string; email: string; status: 'active' | 'invited' | 'blocked'; joined: string }

const names = ['Ada Sample', 'Briar Sample', 'Cedar Sample', 'Dune Sample', 'Elm Sample', 'Fern Sample', 'Glen Sample', 'Heath Sample']
export const people: Person[] = Array.from({ length: 47 }, (_, i) => ({
  id: i + 1,
  name: i < 8 ? names[i] : `${names[i % 8]} ${i + 1}`,
  email: `person${i + 1}@example.test`,
  status: (['active', 'invited', 'blocked'] as const)[i % 3],
  joined: `2026-${String((i % 12) + 1).padStart(2, '0')}-15`,
}))

export const fake = {
  /** Every request, in order, with its arguments. */
  calls: [] as { name: string; args: unknown }[],
  /** The next request of this name fails with this value. */
  fail: {} as Record<string, unknown>,
  /** Every request of these names fails until the name is removed. */
  down: new Set<string>(),
  /** Milliseconds the next request of this name takes. */
  delay: {} as Record<string, number>,
  /** Every request of these names takes this long (StrictMode asks twice). */
  slow: {} as Record<string, number>,
}
Object.assign(window, { fake })
// `?down=load` and `?delay=load:500` set the switches before the first request.
const query = new URLSearchParams(location.search)
for (const name of query.getAll('down')) fake.down.add(name)
for (const entry of query.getAll('delay')) {
  const [name, ms] = entry.split(':')
  fake.slow[name] = Number(ms)
}

export function request<T>(name: string, args: unknown, answer: () => T): Promise<T> {
  fake.calls.push({ name, args: structuredClone(args ?? null) })
  const ms = fake.delay[name] ?? fake.slow[name] ?? 60
  const failure = fake.fail[name] ?? (fake.down.has(name) ? 'down' : undefined)
  delete fake.delay[name]
  delete fake.fail[name]
  return new Promise((resolve, reject) => setTimeout(() => (failure ? reject(failure) : resolve(structuredClone(answer()))), ms))
}
