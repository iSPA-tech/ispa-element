export type Call = { action: string; payload: unknown }
/** How one answer behaves: how long it takes, and the error it gives in place of an answer. */
export type Answer = { delay?: number; fail?: string }

/**
 * A backend in memory. The browser tests read `calls`, every request so far, and fill `answers`, the behaviour of the next requests of an
 * action in order. A request without an entry there answers well after 30ms.
 */
export const fake = { calls: [] as Call[], answers: {} as Record<string, Answer[]> }
Object.assign(window, { fake })

export async function request<T>(action: string, payload: unknown, answer: () => T): Promise<T> {
  fake.calls.push({ action, payload: JSON.parse(JSON.stringify(payload ?? null)) })
  const { delay = 30, fail } = fake.answers[action]?.shift() ?? {}
  await new Promise((resolve) => setTimeout(resolve, delay))
  if (fail) throw new Error(fail)
  return JSON.parse(JSON.stringify(answer())) as T
}

/** Records of one kind, with the requests that a list and an edit dialog make. */
export function createStore<T extends { id: number }>(records: T[]) {
  return {
    list: () => request('list', null, () => records),
    get: (id: number) => request('get', { id }, () => records.find((record) => record.id === id)!),
    save: (record: T) =>
      request('save', record, () => {
        records.splice(records.findIndex(({ id }) => id === record.id), 1, JSON.parse(JSON.stringify(record)) as T)
        return record
      }),
  }
}
