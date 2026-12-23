import { prefersReducedMotion } from './motion.ts'

export type Rotator = { start(): void; stop(): void; readonly running: boolean }

/**
 * Step an index through `words` every `interval` ms and report it, for the rotating keyword of `text-effect`.
 * It never starts under reduced motion or with fewer than two words, and it waits while the document is hidden.
 * Each step reads the OS setting again, so turning reduced motion on after the start holds the word still until it is
 * turned off.
 * `stop()` also removes the visibility listener.
 */
export function createRotator(words: readonly string[], opts: { interval: number /* 500 at least */; onChange: (index: number) => void }): Rotator {
  let index = 0
  let timer: ReturnType<typeof setInterval> | null = null
  let running = false

  const clear = () => {
    if (timer !== null) clearInterval(timer)
    timer = null
  }
  const arm = () => {
    clear()
    timer = setInterval(() => {
      if (prefersReducedMotion()) return
      index = (index + 1) % words.length
      opts.onChange(index)
    }, Math.max(500, opts.interval))
  }
  const onVisibility = () => {
    if (!running) return
    if (document.hidden) clear()
    else arm()
  }

  return {
    start() {
      if (running || words.length < 2 || prefersReducedMotion()) return
      running = true
      document.addEventListener('visibilitychange', onVisibility)
      if (!document.hidden) arm()
    },
    stop() {
      running = false
      clear()
      document.removeEventListener('visibilitychange', onVisibility)
    },
    get running() {
      return running
    },
  }
}
