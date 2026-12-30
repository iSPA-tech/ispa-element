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

/**
 * A value of a date library (`dayjs`, `moment`): its time and how it is written. Its fields hold caches, so they say nothing. An object with
 * an `isSame()` that has neither a time nor a `format()` is no date (an amount of money).
 */
function momentOf(value: object): string | undefined {
  const date = value as { isSame?: unknown; format?: unknown }
  if (typeof date.isSame !== 'function') return undefined
  const written = typeof date.format === 'function'
  let time = NaN
  try {
    time = Number(value)
  } catch {
    // An object without `valueOf()` and `toString()` has no number.
  }
  return written || Number.isFinite(time) ? `${time} ${written ? (date.format as () => string)() : ''}` : undefined
}

/**
 * What an object holds. Nothing for an instance that Vue leaves alone (a `File`, one that is marked raw): its class may keep its state where nobody
 * can read it, or it is too large to walk through. That is so for every instance in a model that is not reactive.
 */
function entriesOf(value: object): Array<[unknown, unknown]> | undefined {
  // Not its other fields, which lead to everything that follows it.
  if (isRef(value)) return [['value', value.value]]
  if (value instanceof Map) return [...value]
  if (value instanceof Set) return [...value].map((one) => [undefined, one])
  if (!isReactive(value) && prototypeOf(value) !== null) return undefined
  return Reflect.ownKeys(value).map((key) => [key, (value as Record<PropertyKey, unknown>)[key]])
}

/** What one copy meets. `blind`: something that Vue does not follow. */
type Walk = { blind: boolean }

/**
 * The objects that one value may consist of. More than a form holds: a value beyond it has no end, because a getter makes a new object at each
 * read. No walk here calls itself, so the depth of a value has no limit.
 */
const MAX_OBJECTS = 1_000_000
function count(objects: number) {
  if (objects > MAX_OBJECTS) throw new RangeError('The value of a field is too large to compare, or has no end')
}

/** The copies that are found in more than one place of a value. Every value that leads back to itself goes through one. */
const shared = new WeakSet<object>()

/** A copy to compare with later, to the full depth. Throws when the value cannot be read. */
export function noteValue(value: unknown, walk: Walk = { blind: false }): unknown {
  const seen = new Map<object, object>()
  // The objects whose content is not noted yet, each before its copy.
  const todo: object[] = []
  const one = (found: unknown): unknown => {
    if (!found || typeof found !== 'object') return found
    if (!isReactive(found)) walk.blind = true
    if (found instanceof Date) return cloneValue(found)
    const object = toRaw(found)
    const known = seen.get(object)
    if (known) return shared.add(known), known
    const copy = Array.isArray(found) ? [] : isPlain(found) ? {} : new Held(found, momentOf(found))
    seen.set(object, copy)
    count(seen.size)
    if (!(copy instanceof Held) || copy.moment === undefined) todo.push(found, copy)
    return copy
  }
  const noted = one(value)
  while (todo.length) {
    const [copy, from] = [todo.pop()!, todo.pop()!]
    if (copy instanceof Held) copy.entries = entriesOf(from)?.map(([key, found]) => [one(key), one(found)])
    else if (Array.isArray(from)) {
      ;(copy as unknown[]).length = from.length
      from.forEach((found, i) => ((copy as unknown[])[i] = one(found)))
    } else {
      // The call tells Vue that the keys are read. The keys themselves come much faster from the object behind the proxy.
      Reflect.ownKeys(from)
      for (const key of Object.keys(toRaw(from))) {
        const found = one((from as Record<string, unknown>)[key])
        if (key === '__proto__') Object.defineProperty(copy, key, { value: found, enumerable: true, configurable: true, writable: true })
        else (copy as Record<string, unknown>)[key] = found
      }
    }
  }
  return noted
}

/** The value that was noted, as `cloneValue` copies it: what that keeps by reference is the object itself. */
export function copyOf(noted: unknown): unknown {
  if (!noted || typeof noted !== 'object') return noted
  if (noted instanceof Held) return noted.value
  if (Array.isArray(noted)) return noted.map(copyOf)
  if (noted instanceof Date) return cloneValue(noted)
  return Object.fromEntries(Object.entries(noted).map(([key, one]) => [key, copyOf(one)]))
}

/** Remembers that these two were compared. True when they were already, or are being compared further out. */
function compared(pairs: Map<object, Set<object>>, noted: object, now: object): boolean {
  const others = pairs.get(noted) ?? new Set()
  if (others.has(now)) return true
  pairs.set(noted, others.add(now))
  return false
}

/** `now` has the content that was noted. Two different instances are the same when their class and all their fields are, and they have some. */
export function sameValue(noted: unknown, now: unknown): boolean {
  const pairs = new Map<object, Set<object>>()
  const todo = [noted, now]
  for (let objects = 0; todo.length; ) {
    const [value, was] = [todo.pop(), todo.pop()]
    if (Object.is(was, value)) continue
    if (!was || !value || typeof was !== 'object' || typeof value !== 'object') return false
    count(++objects)
    if (was instanceof Date) {
      if (!(value instanceof Date) || !Object.is(was.getTime(), value.getTime())) return false
      continue
    }
    if (shared.has(was) && compared(pairs, was, toRaw(value))) continue
    if (was instanceof Held) {
      const object = toRaw(value)
      if (prototypeOf(object) !== prototypeOf(was.object)) return false
      if (was.moment !== undefined) {
        if (was.moment !== momentOf(value)) return false
        continue
      }
      const entries = entriesOf(value)
      if (!holds(was, object, entries?.length)) return false
      if (was.entries && entries) was.entries.forEach(([key, one], i) => todo.push(key, entries[i]![0], one, entries[i]![1]))
      continue
    }
    if (!isPlain(value) || Array.isArray(was) !== Array.isArray(value)) return false
    const [x, y] = [was as Record<string, unknown>, value as Record<string, unknown>]
    const keys = Object.keys(x)
    if (keys.length !== Object.keys(y).length) return false
    for (const key of keys) {
      if (!(key in y)) return false
      todo.push(x[key], y[key])
    }
  }
  return true
}

/** An object of the same class as the noted one, with so many entries, can have the same content. */
function holds(noted: Held, object: object, entries: number | undefined): boolean {
  if (!noted.entries || entries === undefined) return object === noted.object
  if (entries !== noted.entries.length) return false
  // Nothing to compare in an instance without fields.
  return !!entries || object === noted.object || object instanceof Map || object instanceof Set || prototypeOf(object) === null
}

/** Two noted values are the same, apart from what they hold. */
function sameShell(x: unknown, y: unknown): boolean {
  if (Object.is(x, y)) return true
  if (!x || !y || typeof x !== 'object' || typeof y !== 'object') return false
  if (x instanceof Date) return y instanceof Date && Object.is(x.getTime(), y.getTime())
  if (x instanceof Held) return y instanceof Held && prototypeOf(x.object) === prototypeOf(y.object) && x.moment === y.moment && (x.moment !== undefined || holds(x, y.object, y.entries?.length))
  if (y instanceof Date || y instanceof Held || Array.isArray(x) !== Array.isArray(y)) return false
  const keys = Object.keys(x)
  return keys.length === Object.keys(y).length && keys.every((key) => key in y)
}

/**
 * The value is another one than it was. `now` and `again` are noted one after the other: a part that differs between them is different at
 * each read, as what a getter makes can be, and says nothing. The parts beside it count.
 */
function changedBetween(was: unknown, now: unknown, again: unknown): boolean {
  const pairs = new Map<object, Set<object>>()
  const todo = [was, now, again]
  while (todo.length) {
    const [z, y, x] = [todo.pop(), todo.pop(), todo.pop()]
    if (!sameShell(y, z)) continue
    if (!sameShell(x, y)) return true
    if (!x || typeof x !== 'object' || x instanceof Date || (shared.has(x) && compared(pairs, x, y as object))) continue
    if (x instanceof Held) x.entries?.forEach((entry, i) => [0, 1].forEach((side) => todo.push(entry[side], (y as Held).entries![i]![side], (z as Held).entries![i]![side])))
    else for (const key of Object.keys(x)) todo.push(...[x, y, z].map((one) => (one as Record<string, unknown>)[key]))
  }
  return false
}

/** The value that `read` gives is another one than the noted one, or cannot be read. */
export function differs(noted: unknown, read: () => unknown): boolean {
  try {
    const now = read()
    return !sameValue(noted, now) && changedBetween(noted, noteValue(now), noteValue(read()))
  } catch {
    return true
  }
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

  /** The value of `key` is another one now, or cannot be read: then the next note of it fails, where the submit can answer. */
  function moved(key: K): boolean {
    const note = notes.get(key)
    return !!note && differs(note.value, () => read(key))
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
      walk = { blind: false }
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
      if (moved(key)) {
        differed.add(key)
        continue
      }
      // An equal value can consist of new objects, which nobody follows yet.
      try {
        notes.get(key)?.reader()
      } catch {
        differed.add(key)
      }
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
    /** The noted value. Nobody changes it; `copyOf` makes a value of it. */
    noted: (key: K) => notes.get(key)?.value,
    /** The keys whose value differed at some time. When there is none, everything is compared with the values of now. */
    changed(): K[] {
      look()
      if (!differed.size) for (const key of notes.keys()) if (moved(key)) differed.add(key)
      return [...differed]
    },
    end: () => [...notes.keys()].forEach(drop),
  }
}
