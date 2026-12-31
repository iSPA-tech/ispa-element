import Alpine from 'alpinejs'
import IspaAlpine from '@ispa-tech/element-alpine'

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

/** The student form stays on the page while it is sent. */
Alpine.data('studentForm', () => ({
  notice: '',
  async send(form) {
    this.notice = ''
    const sent = new FormData(form)
    try {
      const answer = await fetch(form.action, { method: 'POST', body: sent, headers: { Accept: 'application/json' } })
      if (answer.status === 422) {
        const { unknown } = this.$ispaErrors((await answer.json()).errors, { sent, form })
        this.notice = Object.values(unknown).flat().join(' ')
      } else if (answer.ok) location.assign((await answer.json()).url)
      else this.notice = answer.status === 419 ? 'This page is too old. Please reload it.' : 'Nothing was saved. Please try again.'
    } catch {
      this.notice = 'The server did not answer. Please try again.'
    }
  },
}))

Alpine.plugin(IspaAlpine)
Alpine.start()
