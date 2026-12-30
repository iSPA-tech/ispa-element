// What a person does with a range picker, in random order. Each package plays the same sequences and compares what the fields show with what is sent.
// The times are few, so that a choice often comes back to the value or to what was typed before: that is where a forgotten draft was sent.
export type Step = { do: 'type'; end: 0 | 1; time: string; enter: boolean } | { do: 'hour'; hour: number } | { do: 'field'; end: 0 | 1 } | { do: 'page' } | { do: 'escape' }

/** The value of each run: 10:00 to 12:00. */
export function sequences(count: number, seed = 7): Step[][] {
  const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n
  const step = (): Step => {
    const end = next(2) as 0 | 1
    const kind = next(10)
    if (kind < 4) return { do: 'type', end, time: ['09:00', '10:00', '12:00', '13:00'][next(4)]!, enter: next(3) > 0 }
    if (kind < 8) return { do: 'hour', hour: [9, 10, 12, 13][next(4)]! }
    if (kind < 9) return { do: 'field', end }
    return next(3) ? { do: 'page' } : { do: 'escape' }
  }
  return Array.from({ length: count }, () => [{ do: 'field', end: next(2) as 0 | 1 }, ...Array.from({ length: 1 + next(5) }, step)])
}

/** What is wrong with the end of a run, or an empty string. `before` and `after` are the texts around the submit, `sent` holds one pair for each time that the form was sent. */
export function complaint(run: { before: string[]; after: string[]; sent: string[][]; error: string }): string {
  const { before, after, sent, error } = run
  const text = JSON.stringify(run)
  if (!sent.length) return error ? '' : `nothing was sent, and no reason is shown: ${text}`
  if (sent.length > 1) return `sent more than once: ${text}`
  if (sent[0]!.join() !== after.join()) return `the fields show something else afterwards: ${text}`
  // An end before the start is swapped.
  return [before, [...before].reverse()].some((pair) => pair.join() === sent[0]!.join()) ? '' : `sent what was not shown: ${text}`
}
