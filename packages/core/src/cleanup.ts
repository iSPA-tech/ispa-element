/** Collects teardown functions; `run` calls them once, last added first. Later calls do nothing. */
export function createCleanup(): { add(fn: () => void): void; run(): void } {
  let fns: (() => void)[] = []
  let done = false
  return {
    add(fn) {
      if (done) fn()
      else fns.push(fn)
    },
    run() {
      if (done) return
      done = true
      const queue = fns.reverse()
      fns = []
      for (const fn of queue) fn()
    },
  }
}
