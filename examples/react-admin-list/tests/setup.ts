import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

configure({ testIdAttribute: 'data-test' })
afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
})

// jsdom has no modal dialog methods.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
HTMLDialogElement.prototype.close = function () {
  this.open = false
  this.dispatchEvent(new Event('close'))
}

// jsdom has no media queries. The tests run as a wide screen, so every column of the table is shown.
window.matchMedia = (query: string) =>
  ({ matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList
