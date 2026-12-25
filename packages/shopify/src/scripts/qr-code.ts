import { once } from './start.ts'

/** Load the script that draws the codes, when the first one is about to be on the screen. */
once('qr-code', () => {
  const near = new IntersectionObserver(
    (entries) => {
      const code = entries.find((entry) => entry.isIntersecting)?.target as HTMLElement | undefined
      if (!code) return
      near.disconnect()
      document.head.append(Object.assign(document.createElement('script'), { src: code.dataset.script! }))
    },
    { rootMargin: '400px' },
  )
  const watch = () => document.querySelectorAll('ispa-qr-code[data-script]').forEach((code) => near.observe(code))
  watch()
  // The theme editor adds a block without loading the page again.
  document.addEventListener('shopify:section:load', watch)
})
