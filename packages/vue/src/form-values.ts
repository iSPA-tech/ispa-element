import { cloneValue } from '@ispa-tech/element-core'
import { effect, isReactive, isRef, stop, toRaw } from 'vue'

/** What was noted of an object that `cloneValue` keeps by reference: a `Map`, a `Set`, an instance of a class, an object without a prototype. */
class Held {
  /** The noted entries, when the object can be looked into. */
  entries?: Array<[unknown, unknown]>
  constructor(readonly object: object, readonly moment?: string) {}
}

const prototypeOf = (value: object) => Object.getPrototypeOf(toRaw(value)) as unknown
const isPlain = (value: object) => Array.isArray(value) || prototypeOf(value) === Object.prototype

/** A value of a date library (`dayjs`, `moment`): its time and how it is written. Its fields hold caches, so they say nothing. */
function momentOf(value: object): string | undefined {
  const date = value as { isSame?: unknown; format?: unknown }
  if (typeof date.isSame !== 'function') return undefined
  return `${Number(value)} ${typeof date.format === 'function' ? (date.format as () => string)() : ''}`
}

/**
 * What an object holds. Nothing for one that Vue leaves alone (a `File`, one that is marked raw): its class may keep its state where nobody
 * can read it, or it is too large to walk through. That is so for every instance in a model that is not reactive.
 */
function entriesOf(value: object): Array<[unknown, unknown]> | undefined {
  if ((value as { __v_skip?: boolean }).__v_skip) return undefined
  // Not its other fields, which lead to everything that follows it.
  if (isRef(value)) return [['value', value.value]]
  if (value instanceof Map) return [...value]
  if (value instanceof Set) return [...value].map((one) => [undefined, one])
  if (!isReactive(value) && prototypeOf(value) !== null) return undefined
  return Reflect.ownKeys(value).map((key) => [key, (value as Record<PropertyKey, unknown>)[key]])
}

/** A copy to compare with later, to the full depth. */
export function noteValue(value: unknown, seen = new Map<object, Held>()): unknown {
  if (!value || typeof value !== 'object') return value
  if (value instanceof Date) return cloneValue(value)
  if (Array.isArray(value)) return value.map((one) => noteValue(one, seen))
  if (isPlain(value)) return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, noteValue(one, seen)]))
  const object = toRaw(value)
  const known = seen.get(object)
  if (known) return known
  const held = new Held(object, momentOf(value))
  // Before its content, which can refer to it.
  seen.set(object, held)
  if (held.moment === undefined) held.entries = entriesOf(value)?.map(([key, one]) => [noteValue(key, seen), noteValue(one, seen)])
  return held
}

/** `now` has the content that was noted. Two different instances are the same when their class and all their fields are, and they have some. */
export function sameValue(noted: unknown, now: unknown, seen = new Map<Held, Set<object>>()): boolean {
  if (Object.is(noted, now)) return true
  if (!noted || !now || typeof noted !== 'object' || typeof now !== 'object') return false
  if (noted instanceof Held) return sameObject(noted, now, seen)
  if (noted instanceof Date) return now instanceof Date && Object.is(noted.getTime(), now.getTime())
  if (!isPlain(now) || Array.isArray(noted) !== Array.isArray(now)) return false
  const [x, y] = [noted as Record<string, unknown>, now as Record<string, unknown>]
  const keys = Object.keys(x)
  return keys.length === Object.keys(y).length && keys.every((key) => key in y && sameValue(x[key], y[key], seen))
}

function sameObject(noted: Held, now: object, seen: Map<Held, Set<object>>): boolean {
  const object = toRaw(now)
  if (prototypeOf(object) !== prototypeOf(noted.object)) return false
  if (noted.moment !== undefined) return noted.moment === momentOf(now)
  const entries = entriesOf(now)
  if (!noted.entries || !entries) return object === noted.object
  if (entries.length !== noted.entries.length) return false
  // Nothing to compare in an instance without fields.
  if (!entries.length) return object === noted.object || now instanceof Map || now instanceof Set || prototypeOf(object) === null
  // Compared already, or being compared further out.
  const pairs = seen.get(noted) ?? new Set()
  if (pairs.has(object)) return true
  seen.set(noted, pairs.add(object))
  return noted.entries.every(([key, one], i) => sameValue(key, entries[i]![0], seen) && sameValue(one, entries[i]![1], seen))
}

/**
 * Notes the values of these keys at one moment and tells which of them differed since, at any time when other code could read them.
 *
 * Each value is read once, in an effect that Vue calls at a write to something it read. The first write only makes the form look at that
 * value when the code that wrote has ended, so many writes cost one look. What is put back by then was never there for anybody else.
 * Vue sees no write to a model that is not reactive, in a date or in an object that it leaves alone: `changed` compares those, but a value
 * that came back is not seen there.
 */
export function followValues<K>(keys: Iterable<K>, read: (key: K) => unknown) {
  const notes = new Map<K, { value: unknown; reader: { (): void; effect: unknown } }>()
  const written = new Set<K>()
  const differed = new Set<K>()
  let ended = false

  /** The value of `key` is another one now. One that is different at each read, as a getter that makes an object can be, did not change. */
  function moved(key: K): boolean {
    const note = notes.get(key)
    if (!note) return false
    const now = read(key)
    return !sameValue(note.value, now) && sameValue(noteValue(now), read(key))
  }
  function end() {
    if (ended) return
    ended = true
    for (const { reader } of notes.values()) stop(reader as Parameters<typeof stop>[0])
  }
  /** Looks at what was written. Other code is about to run, or has run. */
  function look() {
    if (ended || !written.size) return
    const keys = [...written]
    written.clear()
    for (const key of keys) if (moved(key)) differed.add(key)
    // One is enough: everything is checked again.
    if (differed.size) return end()
    // An equal value can consist of new objects, which nobody follows yet.
    for (const key of keys) notes.get(key)!.reader()
  }

  for (const key of keys) {
    let value: unknown
    const reader = effect(() => void (value = noteValue(read(key))), {
      scheduler: () => {
        if (ended) return
        if (!written.size) queueMicrotask(look)
        written.add(key)
      },
    })
    notes.set(key, { value, reader })
  }
  return {
    has: (key: K) => notes.has(key),
    look,
    moved,
    end,
    /** The keys whose value differed at some time, or differs now. */
    changed: () => (look(), [...notes.keys()].filter((key) => differed.has(key) || moved(key))),
  }
}
