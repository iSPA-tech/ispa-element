import { cloneValue } from '@ispa-tech/element-core'
import { effect, isReactive, isRef, stop, toRaw } from 'vue'

/** What was noted of an object that `cloneValue` keeps by reference: a `Map`, a `Set`, an instance of a class, an object without a prototype. */
class Held {
  /** The noted entries, when the object can be looked into. */
  entries?: Array<[unknown, unknown]>
  readonly object: object
  /** `value` as it was read, so maybe the reactive one. */
  constructor(readonly value: object, readonly moment?: string) {
    this.object = toRaw(value)
  }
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

/** What one copy meets. `blind`: something that Vue does not follow. */
type Walk = { seen: Map<object, Held>; blind: boolean }

/** A copy to compare with later, to the full depth. */
export function noteValue(value: unknown, walk: Walk = { seen: new Map(), blind: false }): unknown {
  if (!value || typeof value !== 'object') return value
  if (!isReactive(value)) walk.blind = true
  if (value instanceof Date) return cloneValue(value)
  if (Array.isArray(value)) return value.map((one) => noteValue(one, walk))
  if (isPlain(value)) {
    const copy: Record<string, unknown> = {}
    // The call tells Vue that the keys are read. The keys themselves come much faster from the object behind the proxy.
    Reflect.ownKeys(value)
    for (const key of Object.keys(toRaw(value))) {
      const one = noteValue((value as Record<string, unknown>)[key], walk)
      if (key === '__proto__') Object.defineProperty(copy, key, { value: one, enumerable: true, configurable: true, writable: true })
      else copy[key] = one
    }
    return copy
  }
  const known = walk.seen.get(toRaw(value))
  if (known) return known
  const held = new Held(value, momentOf(value))
  // Before its content, which can refer to it.
  walk.seen.set(held.object, held)
  if (held.moment === undefined) held.entries = entriesOf(value)?.map(([key, one]) => [noteValue(key, walk), noteValue(one, walk)])
  return held
}

/** The value that was noted, as `cloneValue` copies it: what that keeps by reference is the object itself. */
function copyOf(noted: unknown): unknown {
  if (!noted || typeof noted !== 'object') return noted
  if (noted instanceof Held) return noted.value
  if (Array.isArray(noted)) return noted.map(copyOf)
  if (noted instanceof Date) return cloneValue(noted)
  return Object.fromEntries(Object.entries(noted).map(([key, one]) => [key, copyOf(one)]))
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
 * Notes the values of keys at one moment and tells which of them differed since, at any time when other code could read them.
 *
 * Each value is read once, in an effect that Vue calls at a write to something it read. The first write only makes the form look at that
 * value when the code that wrote has ended, so many writes cost one look. What is put back by then was never there for anybody else.
 * Vue sees no write to a model that is not reactive, in a date or in an object that it leaves alone: `changed` compares those, but a value
 * that came back is not seen there.
 */
export function followValues<K>(read: (key: K) => unknown) {
  type Note = { value: unknown; blind: boolean; reader: { (): void; effect: unknown } }
  const notes = new Map<K, Note>()
  const written = new Set<K>()
  const differed = new Set<K>()

  /** The value of `key` is another one now. One that is different at each read, as a getter that makes an object can be, did not change. */
  function moved(key: K): boolean {
    const note = notes.get(key)
    if (!note) return false
    const now = read(key)
    return !sameValue(note.value, now) && sameValue(noteValue(now), read(key))
  }
  function drop(key: K) {
    const note = notes.get(key)
    if (note) stop(note.reader as Parameters<typeof stop>[0])
    notes.delete(key)
    written.delete(key)
    differed.delete(key)
  }
  function add(key: K) {
    let walk!: Walk
    let value: unknown
    const reader = effect(() => {
      walk = { seen: new Map(), blind: false }
      value = noteValue(read(key), walk)
    }, {
      scheduler: () => {
        // One that differed stays so, and one that is gone does not count.
        if (notes.get(key) !== note || differed.has(key)) return
        if (!written.size) queueMicrotask(look)
        written.add(key)
      },
    })
    // A single value is compared at no cost, also when only the way to it is not followed.
    const note: Note = { value, blind: walk.blind || !value || typeof value !== 'object', reader }
    notes.set(key, note)
  }
  /** Looks at what was written. Other code is about to run, or has run. */
  function look() {
    if (!written.size) return
    const keys = [...written]
    written.clear()
    for (const key of keys) {
      if (moved(key)) differed.add(key)
      // An equal value can consist of new objects, which nobody follows yet.
      else notes.get(key)?.reader()
    }
  }

  return {
    has: (key: K) => notes.has(key),
    look,
    moved,
    /** Notes the values of now, of these keys only. One that did not differ is noted already. */
    renew(keys: K[]) {
      look()
      const wanted = new Set(keys)
      for (const key of [...notes.keys()]) if (!wanted.has(key) || differed.has(key) || (notes.get(key)!.blind && moved(key))) drop(key)
      for (const key of keys) if (!notes.has(key)) add(key)
    },
    /** A new copy of the noted value. */
    copy: (key: K) => copyOf(notes.get(key)?.value),
    /** The keys whose value differed at some time. When there is none, everything is compared with the values of now. */
    changed(): K[] {
      look()
      if (!differed.size) for (const key of notes.keys()) if (moved(key)) differed.add(key)
      return [...differed]
    },
    end: () => [...notes.keys()].forEach(drop),
  }
}
