import { bemClasses, enterStack, lightboxRecipe, lockBodyScroll, nextZoom, swipeDirection, wrapIndex } from '@ispa-tech/element-core'
import { requestClose } from './dialog.ts'
import { draw, escapeText, IspaElement, textOf } from './base.ts'

const ICONS = {
  close: 'M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z',
  zoom: 'M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9zm6.25-2.5a.75.75 0 011.5 0v1.75h1.75a.75.75 0 010 1.5H9.75v1.75a.75.75 0 01-1.5 0V9.75H6.5a.75.75 0 010-1.5h1.75V6.5z',
  previous: 'M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z',
  next: 'M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z',
}

/**
 * `<ispa-lightbox class="ispa-lightbox">` around thumbnails that link to the large picture: `<a class="ispa-lightbox__thumbnail" href="large.jpg"
 * data-caption="…"><img alt="…"></a>`. A press opens the picture over the page, with the arrow keys, a swipe and a zoom. Without the script
 * the links open the pictures. It sends `ispa:open` and `ispa:close`.
 */
export class IspaLightbox extends IspaElement {
  protected start(): () => void {
    const { parts } = bemClasses(lightboxRecipe)
    const links = () => [...this.querySelectorAll<HTMLAnchorElement>('a.ispa-lightbox__thumbnail')]
    const text = (key: string, fallback: string) => textOf(this, `ispa.lightbox.${key}`, fallback)
    let dialog: HTMLDialogElement | null = null
    let at = 0
    let zoom = 1
    let from: HTMLElement | null = null
    let unlock: (() => void) | null = null
    let leave: ReturnType<typeof enterStack> | null = null
    const part = (name: string) => dialog!.querySelector<HTMLElement>(`[data-part="${name}"]`)!
    const image = () => part('stage').firstElementChild as HTMLImageElement

    const setZoom = (next: number) => {
      zoom = next
      const el = image()
      el.className = bemClasses(lightboxRecipe, { zoom: zoom > 1 ? 'zoomed' : 'fit' }).parts.image!
      el.style.scale = String(zoom)
      if (zoom === 1) el.style.transformOrigin = ''
      part('zoom').setAttribute('aria-pressed', String(zoom > 1))
    }
    const show = (next: number) => {
      const all = links()
      at = wrapIndex(next, all.length)
      const alt = all[at]!.querySelector('img')?.alt ?? ''
      const caption = all[at]!.dataset.caption ?? ''
      // A new element, so the picture before it is not seen while this one loads.
      image().replaceWith(Object.assign(document.createElement('img'), { src: all[at]!.href, alt, draggable: false }))
      setZoom(1)
      dialog!.setAttribute('aria-label', caption || alt || text('label', 'Picture'))
      part('caption').textContent = caption
      part('caption').hidden = !caption
      part('counter').textContent = text('counter', '{n} of {total}').replace('{n}', String(at + 1)).replace('{total}', String(all.length))
      for (const name of ['previous', 'next']) part(name).hidden = all.length < 2
    }

    const build = () => {
      const button = (name: keyof typeof ICONS, label: string) =>
        `<button type="button" class="${parts[name]}" data-part="${name}" aria-label="${escapeText(label)}"><svg class="${parts.icon}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="${ICONS[name]}"/></svg></button>`
      const el = draw<HTMLDialogElement>(
        `<dialog class="${parts.dialog}"><div class="${parts.mask}" data-part="mask">${button('close', text('close', 'Close'))}${button('zoom', text('zoom', 'Zoom'))}` +
          `${button('previous', text('prev', 'Previous image'))}${button('next', text('next', 'Next image'))}<div class="${parts.stage}" data-part="stage"><img alt=""></div>` +
          `<p class="${parts.caption}" data-part="caption"></p><p class="${parts.counter}" data-part="counter"></p></div></dialog>`,
      )
      let start: { x: number; y: number } | null = null
      let swiped = false
      el.addEventListener('click', (event) => {
        const target = event.target as Element
        const name = target.closest<HTMLElement>('[data-part]')?.dataset.part
        if (target === el || target === part('mask') || name === 'close') requestClose(el)
        else if (name === 'previous') show(at - 1)
        else if (name === 'next') show(at + 1)
        else if (name === 'zoom') setZoom(nextZoom(zoom))
        else if (target === image() && !swiped) setZoom(nextZoom(zoom))
      })
      el.addEventListener('keydown', (event) => {
        const keys: Record<string, () => void> = { ArrowRight: () => links().length > 1 && show(at + 1), ArrowLeft: () => links().length > 1 && show(at - 1), '+': () => setZoom(2), '=': () => setZoom(2), '-': () => setZoom(1) }
        if (!keys[event.key]) return
        event.preventDefault()
        keys[event.key]!()
      })
      const stage = el.querySelector<HTMLElement>('[data-part="stage"]')!
      stage.addEventListener('pointerdown', (event) => {
        start = { x: event.clientX, y: event.clientY }
        swiped = false
      })
      stage.addEventListener('pointerup', (event) => {
        const direction = start ? swipeDirection(event.clientX - start.x, event.clientY - start.y) : 0
        start = null
        if (!direction || links().length < 2) return
        swiped = true
        show(at + direction)
      })
      // While zoomed the picture follows the pointer: the point under it stays in view.
      stage.addEventListener('pointermove', (event) => {
        const box = stage.getBoundingClientRect()
        if (zoom === 1 || !box.width || !box.height) return
        image().style.transformOrigin = `${Math.round(((event.clientX - box.left) / box.width) * 100)}% ${Math.round(((event.clientY - box.top) / box.height) * 100)}%`
      })
      el.addEventListener('close', () => {
        unlock?.()
        unlock = null
        leave?.()
        leave = null
        from?.focus()
        this.dispatchEvent(new CustomEvent('ispa:close', { bubbles: true }))
      })
      this.append(el)
      return el
    }

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a.ispa-lightbox__thumbnail')
      // A click with a modifier key opens the link in a new tab or window, or saves it.
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      from = link
      dialog ??= build()
      show(links().indexOf(link))
      leave ??= enterStack(dialog)
      dialog.showModal()
      unlock ??= lockBodyScroll()
      this.dispatchEvent(new CustomEvent('ispa:open', { bubbles: true }))
    }
    this.addEventListener('click', onClick)
    return () => {
      this.removeEventListener('click', onClick)
      unlock?.()
      dialog?.remove()
      leave?.()
      leave = null
    }
  }
}
