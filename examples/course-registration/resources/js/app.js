import Alpine from 'alpinejs'
import IspaAlpine from '@ispa-tech/element-alpine'

/**
 * The search in the enrol dialog of a course. The server answers with a piece of HTML that holds the students as radio buttons
 * (resources/views/enrolments/results.blade.php), so the choice is an ordinary field of the form.
 */
Alpine.data('studentSearch', (url) => ({
  state: 'ready',
  message: '',
  request: null,
  // Enter was pressed before the answer came: go to the first student when it is here.
  hurry: false,

  // At the first letter the old answer goes away. Nobody can choose a student of an earlier search.
  typed() {
    this.request?.abort()
    this.hurry = false
    this.message = ''
    this.$refs.results.replaceChildren()
    this.state = 'loading'
  },

  async search(text) {
    if (text.trim() === '') return void (this.state = 'ready')
    this.request?.abort()
    const { signal } = (this.request = new AbortController())
    this.state = 'loading'
    try {
      // The header keeps Laravel from taking this address for the page to go back to.
      const response = await fetch(`${url}?${new URLSearchParams({ q: text })}`, { signal, headers: { 'X-Requested-With': 'XMLHttpRequest' } })
      if (!response.ok) throw new Error(`The search answered ${response.status}.`)
      const html = await response.text()
      if (signal.aborted) return
      this.$refs.results.innerHTML = html
      this.message = this.$refs.results.firstElementChild.dataset.message
      this.state = 'ready'
      if (this.hurry) this.first()
    } catch {
      if (!signal.aborted) this.state = 'failed'
    }
  },

  first() {
    if (this.state === 'loading') return void (this.hurry = true)
    const radio = this.$refs.results.querySelector('input:enabled')
    radio?.click()
    radio?.focus()
  },
}))

/** The two dates of the course form, and what they mean in words. */
Alpine.data('courseDates', ({ first, last }) => ({
  first,
  last,
  summary() {
    const [from, to] = [this.first, this.last].map((date) => new Date(`${date}T00:00Z`))
    if (isNaN(from)) return 'A course meets once a week, on the weekday of its first date.'
    const day = from.toLocaleDateString('en', { weekday: 'long', timeZone: 'UTC' })
    if (isNaN(to) || to < from) return `Meets on ${day}s.`
    const times = Math.floor((to - from) / (7 * 24 * 3600 * 1000)) + 1
    return times === 1 ? `Meets once, on a ${day}.` : `Meets on ${day}s, ${times} times.`
  },
}))

Alpine.plugin(IspaAlpine)
Alpine.start()
