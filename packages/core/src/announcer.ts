/**
 * Write messages into one live region one after the other, `gap` milliseconds apart, so several messages raised together
 * are all read. The first one is written at once. The same words twice in a row are written with the region emptied in
 * between, or nothing is announced the second time.
 */
export function createAnnouncer(write: (text: string) => void, gap = 150): { say: (text: string) => void; stop: () => void } {
  const waiting: string[] = []
  let last = ''
  let timer: ReturnType<typeof setTimeout> | null = null
  const next = () => {
    const text = waiting.shift()
    timer = text === undefined ? null : setTimeout(next, gap)
    if (text !== undefined) write(text)
  }
  return {
    say(text) {
      if (text === last) waiting.push('')
      last = text
      waiting.push(text)
      if (timer === null) next()
    },
    stop() {
      if (timer !== null) clearTimeout(timer)
      timer = null
      waiting.length = 0
      last = ''
    },
  }
}
