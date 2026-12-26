import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createToastQueue, runToastAction, type Toast } from '../src/index.ts'

const input = (content: string, extra: Record<string, unknown> = {}) => ({ content, variant: 'info' as const, duration: 3, ...extra })

function listen(queue: ReturnType<typeof createToastQueue<string>>) {
  let list: Toast[] = []
  const stop = queue.subscribe((next) => {
    list = next
  })
  return { get contents() { return list.map((t) => t.content) }, get list() { return list }, stop }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('createToastQueue', () => {
  it('queue drops oldest beyond max', () => {
    const queue = createToastQueue()
    const seen = listen(queue)
    for (let i = 1; i <= 7; i++) queue.push(input(`t${i}`, { duration: 0 }))
    expect(seen.contents).toEqual(['t3', 't4', 't5', 't6', 't7'])
    const small = createToastQueue({ max: 2 })
    const seenSmall = listen(small)
    for (let i = 1; i <= 3; i++) small.push(input(`s${i}`))
    expect(seenSmall.contents).toEqual(['s2', 's3'])
    // A dropped toast's timer is gone with it: nothing else disappears early.
    vi.advanceTimersByTime(2999)
    expect(seenSmall.contents).toEqual(['s2', 's3'])
  })

  it('the pointer and the focus hold a toast independently, and a replace by key keeps the hold', () => {
    const queue = createToastQueue()
    const seen = listen(queue)
    const id = queue.push(input('Deleted', { duration: 1, key: 'k' }))
    queue.pause(id, 'focus')
    queue.pause(id)
    queue.resume(id)
    vi.advanceTimersByTime(5000)
    expect(seen.contents).toEqual(['Deleted'])
    queue.push(input('Replaced', { duration: 1, key: 'k' }))
    vi.advanceTimersByTime(5000)
    expect(seen.contents).toEqual(['Replaced'])
    queue.resume(id, 'focus')
    vi.advanceTimersByTime(1000)
    expect(seen.contents).toEqual([])
    // The hold ends with the toast: a new one under the same key leaves by itself.
    queue.push(input('Kept', { duration: 1, key: 'k' }))
    queue.pause(id)
    queue.dismiss(id)
    queue.push(input('New', { duration: 1, key: 'k' }))
    vi.advanceTimersByTime(1000)
    expect(seen.contents).toEqual([])
  })

  it('same key replaces', () => {
    const queue = createToastQueue()
    const seen = listen(queue)
    queue.push(input('first', { duration: 0 }))
    const id = queue.push({ content: 'Saving', variant: 'loading', duration: 0, key: 'save' })
    queue.push(input('last', { duration: 0 }))
    const again = queue.push({ content: 'Saved', variant: 'success', duration: 2, key: 'save' })
    expect(again).toBe(id)
    // Replaced in place: same position, new content and variant, and the new timer applies.
    expect(seen.contents).toEqual(['first', 'Saved', 'last'])
    expect(seen.list[1]).toMatchObject({ id, variant: 'success', key: 'save' })
    vi.advanceTimersByTime(2000)
    expect(seen.contents).toEqual(['first', 'last'])
  })

  it('removes a toast when its duration ends, and keeps a sticky one', () => {
    const queue = createToastQueue()
    const seen = listen(queue)
    queue.push(input('short', { duration: 1 }))
    queue.push(input('sticky', { duration: 0 }))
    queue.push(input('long', { duration: 3 }))
    vi.advanceTimersByTime(999)
    expect(seen.contents).toEqual(['short', 'sticky', 'long'])
    vi.advanceTimersByTime(1)
    expect(seen.contents).toEqual(['sticky', 'long'])
    vi.advanceTimersByTime(60_000)
    expect(seen.contents).toEqual(['sticky'])
  })

  it('pause stops the timer', () => {
    const queue = createToastQueue()
    const seen = listen(queue)
    const id = queue.push(input('hover me', { duration: 3 }))
    vi.advanceTimersByTime(2000)
    queue.pause(id)
    expect(seen.list[0]!.paused).toBe(true)
    vi.advanceTimersByTime(60_000)
    expect(seen.contents).toEqual(['hover me'])
    // Resume continues with the time that was left, not the full duration.
    queue.resume(id)
    expect(seen.list[0]!.paused).toBe(false)
    vi.advanceTimersByTime(999)
    expect(seen.contents).toEqual(['hover me'])
    vi.advanceTimersByTime(1)
    expect(seen.contents).toEqual([])
    // Pausing or resuming something that is gone is harmless.
    expect(() => {
      queue.pause(id)
      queue.resume('nope')
    }).not.toThrow()
  })

  it('dismiss removes one toast and clear removes all', () => {
    const queue = createToastQueue()
    const seen = listen(queue)
    const a = queue.push(input('a'))
    queue.push(input('b'))
    queue.dismiss(a)
    expect(seen.contents).toEqual(['b'])
    queue.dismiss(a)
    queue.clear()
    expect(seen.contents).toEqual([])
    vi.advanceTimersByTime(10_000)
    expect(seen.contents).toEqual([])
  })

  it('holds its timers until something is listening', () => {
    // A toast raised before any host is mounted (a router guard) must still be there when the host arrives.
    const queue = createToastQueue()
    queue.push(input('early', { duration: 3 }))
    vi.advanceTimersByTime(60_000)
    const seen = listen(queue)
    expect(seen.contents).toEqual(['early'])
    vi.advanceTimersByTime(2999)
    expect(seen.contents).toEqual(['early'])
    vi.advanceTimersByTime(1)
    expect(seen.contents).toEqual([])
  })

  it('tells every subscriber at once on subscribe and on each change, until it unsubscribes', () => {
    const queue = createToastQueue()
    queue.push(input('a', { duration: 0 }))
    const first = vi.fn()
    const stop = queue.subscribe(first)
    expect(first).toHaveBeenCalledOnce()
    expect(first.mock.calls[0]![0]).toHaveLength(1)
    queue.push(input('b', { duration: 0 }))
    expect(first).toHaveBeenCalledTimes(2)
    // Each notification is a new array: a subscriber may keep it.
    expect(first.mock.calls[0]![0]).not.toBe(first.mock.calls[1]![0])
    stop()
    queue.push(input('c', { duration: 0 }))
    expect(first).toHaveBeenCalledTimes(2)
  })

  it('gives each toast its own id, and the key as id when there is one', () => {
    const queue = createToastQueue()
    const a = queue.push(input('a'))
    const b = queue.push(input('b'))
    expect(a).not.toBe(b)
    expect(queue.push(input('c', { key: 'upload' }))).toBe('upload')
  })
  it('calls onClose when a toast leaves, not when it is replaced', () => {
    vi.useFakeTimers()
    const queue = createToastQueue({ max: 2 })
    const stop = queue.subscribe(() => {})
    const closed: string[] = []
    const push = (name: string, extra: object = {}) => queue.push({ content: name, variant: 'info', duration: 0, onClose: () => closed.push(name), ...extra })

    const first = push('dismissed')
    queue.dismiss(first)
    push('timed out', { duration: 1 })
    vi.advanceTimersByTime(1000)
    push('replaced', { key: 'k' })
    push('replacement', { key: 'k' })
    expect(closed).toEqual(['dismissed', 'timed out'])
    // Over the limit: the oldest leaves. Then clear closes the rest.
    push('pushes out the oldest')
    push('last')
    expect(closed).toEqual(['dismissed', 'timed out', 'replacement'])
    queue.clear()
    expect(closed).toEqual(['dismissed', 'timed out', 'replacement', 'pushes out the oldest', 'last'])
    stop()
    vi.useRealTimers()
  })
})

describe('toast action', () => {
  const action = { label: 'Undo', onClick: () => {} }

  it('keeps a toast with an action for at least ten seconds, and leaves other durations alone', () => {
    const queue = createToastQueue()
    const seen = listen(queue)
    queue.push(input('With action', { action }))
    queue.push(input('Longer', { action, duration: 15 }))
    queue.push(input('Plain'))
    expect(seen.list.map((t) => t.duration)).toEqual([10, 15, 3])
    vi.advanceTimersByTime(3000)
    expect(seen.contents).toEqual(['With action', 'Longer'])
    vi.advanceTimersByTime(7000)
    expect(seen.contents).toEqual(['Longer'])
    vi.advanceTimersByTime(5000)
    expect(seen.contents).toEqual([])
  })

  it('keeps a sticky toast with an action sticky', () => {
    const queue = createToastQueue()
    const seen = listen(queue)
    queue.push(input('Sticky', { action, duration: 0 }))
    vi.advanceTimersByTime(600_000)
    expect(seen.contents).toEqual(['Sticky'])
    expect(seen.list[0]!.duration).toBe(0)
  })

  it('keeps the action on the toast, and a paused toast with an action is not removed', () => {
    const queue = createToastQueue()
    const seen = listen(queue)
    const id = queue.push(input('Hold', { action }))
    expect(seen.list[0]!.action).toBe(action)
    vi.advanceTimersByTime(4000)
    queue.pause(id)
    vi.advanceTimersByTime(600_000)
    expect(seen.contents).toEqual(['Hold'])
    queue.resume(id)
    vi.advanceTimersByTime(5999)
    expect(seen.contents).toEqual(['Hold'])
    vi.advanceTimersByTime(1)
    expect(seen.contents).toEqual([])
  })
})

describe('runToastAction', () => {
  it('calls onClick', () => {
    const onClick = vi.fn()
    runToastAction({ label: 'Undo', onClick })
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('dispatches the named event on the target, with window as the default', () => {
    const seen = vi.fn()
    window.addEventListener('post-undo', seen)
    runToastAction({ label: 'Undo', event: 'post-undo' })
    window.removeEventListener('post-undo', seen)
    expect(seen).toHaveBeenCalledOnce()
    const target = new EventTarget()
    const own = vi.fn()
    target.addEventListener('x', own)
    runToastAction({ label: 'Undo', event: 'x' }, target)
    expect(own).toHaveBeenCalledOnce()
  })

  it('does both in order, and does nothing for an action with neither', () => {
    const order: string[] = []
    window.addEventListener('both', () => order.push('event'), { once: true })
    runToastAction({ label: 'Undo', onClick: () => order.push('click'), event: 'both' })
    expect(order).toEqual(['click', 'event'])
    expect(() => runToastAction({ label: 'Undo' })).not.toThrow()
  })
})

describe('waiting queue and merging', () => {
  it('holds what is over the limit, demotes when the limit shrinks and keeps the time left', () => {
    const queue = createToastQueue({ max: 2, wait: true })
    const seen = listen(queue)
    queue.push(input('a', { duration: 0 }))
    queue.push(input('b', { duration: 3 }))
    queue.push(input('c', { duration: 0 }))
    expect(seen.contents).toEqual(['a', 'b'])
    vi.advanceTimersByTime(1000)
    queue.setMax(1)
    vi.advanceTimersByTime(60_000)
    expect(seen.contents).toEqual(['a'])
    queue.setMax(3)
    expect(seen.contents).toEqual(['a', 'b', 'c'])
    vi.advanceTimersByTime(2000)
    expect(seen.contents).toEqual(['a', 'c'])
  })

  it('counts a repeated mergeKey on a shown or waiting toast, and keeps a sticky one sticky', () => {
    const queue = createToastQueue({ max: 1, wait: true })
    const seen = listen(queue)
    const first = queue.push(input('a', { mergeKey: 'a', duration: 0 }))
    queue.push(input('b', { mergeKey: 'b' }))
    expect(queue.push(input('a', { mergeKey: 'a' }))).toBe(first)
    queue.push(input('b', { mergeKey: 'b' }))
    vi.advanceTimersByTime(60_000)
    expect(seen.list.map((t) => t.count)).toEqual([2])
    queue.dismiss(first)
    expect(seen.list.map((t) => [t.content, t.count])).toEqual([['b', 2]])
  })
})
