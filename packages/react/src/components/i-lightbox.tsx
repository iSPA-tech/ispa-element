'use client'

/*
 * What it does: A grid of image thumbnails that open the full image in a dialog with previous and next, a counter, a caption, swipe and zoom.
 * Needs: @ispa-tech/element-css/lightbox.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/lightbox
 */
import { bemClasses, lightboxRecipe, modalDialog, nextZoom, safeHref, swipeDirection, wrapIndex } from '@ispa-tech/element-core'
import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface ILightboxItem {
  src: string
  thumb?: string
  alt: string
  caption?: string
  width?: number
  height?: number
}

export interface ILightboxProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onClose'> {
  items: ILightboxItem[]
  /** Thumbnails per row from the small breakpoint: 2, 3 or 4. */
  columns?: number
  /** Shape of every thumbnail, such as `4/3`. */
  ratio?: string
  /** Index of the open picture, or `null` when closed. Left out, the lightbox opens and closes by itself. */
  index?: number | null
  onIndexChange?: (index: number | null) => void
  onOpen?: () => void
  onClose?: () => void
}

const CLOSE = 'M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z'
const ZOOM = 'M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9zm6.25-2.5a.75.75 0 011.5 0v1.75h1.75a.75.75 0 010 1.5H9.75v1.75a.75.75 0 01-1.5 0V9.75H6.5a.75.75 0 010-1.5h1.75V6.5z'
const PREVIOUS = 'M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z'
const NEXT = 'M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z'
const CENTER = '50% 50%'
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// The link to the full file. A `data:` picture keeps its link, without which the keyboard cannot reach the thumbnail; browsers never
// open such an address as a page.
const fileHref = (src: string) => safeHref(src) ?? (/^\s*data:image\//i.test(src) ? src : undefined)

const Icon = ({ className, d }: { className?: string; d: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" clipRule="evenodd" d={d} />
  </svg>
)

export function ILightbox({ items, columns = 3, ratio = '4/3', index, onIndexChange, onOpen, onClose, className, ...rest }: ILightboxProps) {
  const { t } = useIspaConfig()
  const list = Array.isArray(items) ? items.filter((item) => item && typeof item.src === 'string') : []
  const valid = (at: number | null | undefined) => (typeof at === 'number' && Number.isInteger(at) && at >= 0 && at < list.length ? at : null)
  const [inner, setInner] = useState<number | null>(null)
  const current = valid(index === undefined ? inner : index)
  const item = current === null ? null : list[current]!
  const [built, setBuilt] = useState(current !== null)
  if (current !== null && !built) setBuilt(true)
  const [zoom, setZoom] = useState(1)
  const [origin, setOrigin] = useState(CENTER)
  useBrowserLayoutEffect(() => {
    setZoom(1)
    setOrigin(CENTER)
  }, [current])

  const show = (at: number | null) => {
    const next = valid(at)
    setInner(next)
    if (next !== current) onIndexChange?.(next)
  }

  const latest = useRef({ current, show, onOpen, onClose })
  useBrowserLayoutEffect(() => void (latest.current = { current, show, onOpen, onClose }))
  // The list became shorter than the open picture: that closes, and the page is told.
  const wasOpen = useRef(false)
  useEffect(() => {
    if (wasOpen.current && current === null && (index === undefined ? inner : index) !== null) {
      setInner(null)
      onIndexChange?.(null)
    }
    wasOpen.current = current !== null
  }, [current])

  const dialog = useRef<HTMLDialogElement>(null)
  const [events, setEvents] = useState<ReturnType<typeof modalDialog>>()
  // One controller for each time the dialog is in the page (StrictMode mounts it twice).
  useEffect(() => {
    if (!built) return
    const controller = modalDialog({
      open: () => latest.current.current !== null,
      keyboard: () => true,
      maskClosable: () => true,
      requestClose: () => latest.current.show(null),
      changed: (open) => (open ? latest.current.onOpen : latest.current.onClose)?.(),
      settled: (fn) => void setTimeout(fn),
    })
    controller.setDialog(dialog.current)
    setEvents(controller)
    return controller.destroy
  }, [built])
  useEffect(() => events?.sync(), [events, current])
  useEffect(() => {
    const el = dialog.current
    if (!el || !events) return
    el.addEventListener('cancel', events.onCancel)
    return () => el.removeEventListener('cancel', events.onCancel)
  }, [events])

  const openAt = (event: MouseEvent<HTMLAnchorElement>, at: number) => {
    // The thumbnail is a real link: a click with a modifier key opens it in a new tab or window, or saves it.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    // Some browsers do not focus a link on click; the dialog hands focus back to what had it.
    event.currentTarget.focus()
    show(at)
  }
  const move = (by: number) => {
    if (current !== null && list.length > 1) show(wrapIndex(current + by, list.length))
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') move(1)
    else if (event.key === 'ArrowLeft') move(-1)
    else if (event.key === '+' || event.key === '=') setZoom(2)
    else if (event.key === '-') setZoom(1)
    else return
    event.preventDefault()
  }

  // Swipe on the picture; a press that did not move is a tap, which toggles the zoom.
  const start = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const onDown = (event: PointerEvent) => {
    start.current = { x: event.clientX, y: event.clientY }
    swiped.current = false
  }
  const onUp = (event: PointerEvent) => {
    if (!start.current) return
    const direction = swipeDirection(event.clientX - start.current.x, event.clientY - start.current.y)
    start.current = null
    if (direction !== 0) {
      swiped.current = true
      move(direction)
    }
  }
  const onImageClick = () => {
    if (swiped.current) swiped.current = false
    else setZoom(nextZoom(zoom))
  }
  // While zoomed the picture follows the pointer: the point under it stays in view.
  const onMove = (event: PointerEvent) => {
    if (zoom === 1) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    setOrigin(`${Math.round(((event.clientX - rect.left) / rect.width) * 100)}% ${Math.round(((event.clientY - rect.top) / rect.height) * 100)}%`)
  }

  const { root, parts } = bemClasses(lightboxRecipe, { columns: `cols-${columns}`, zoom: zoom > 1 ? 'zoomed' : 'fit' })
  const shape = /^[0-9.]+\s*\/\s*[0-9.]+$/.test(ratio) ? ratio : '4/3'
  return (
    <div {...rest} className={cx('i-lightbox', root, className)}>
      <div className={parts.grid} data-part="grid">
        {list.map((entry, at) => (
          <a key={at} href={fileHref(entry.src)} className={parts.thumbnail} style={{ aspectRatio: shape }} data-part="thumbnail" onClick={(event) => openAt(event, at)}>
            <img className={parts.thumb} src={entry.thumb || entry.src} alt={entry.alt} width={entry.width} height={entry.height} loading="lazy" decoding="async" />
          </a>
        ))}
      </div>
      {built && (
        <dialog
          ref={dialog}
          className={parts.dialog}
          aria-label={item?.caption || item?.alt || undefined}
          onMouseDown={(event) => events?.onMousedown(event.nativeEvent)}
          onClick={(event) => events?.onClick(event.nativeEvent)}
          onKeyDown={onKey}
        >
          <div className={parts.mask} data-mask="">
            <button type="button" className={parts.close} data-part="close" aria-label={t('ispa.lightbox.close', 'Close')} onClick={() => show(null)}>
              <Icon className={parts.icon} d={CLOSE} />
            </button>
            <button type="button" className={parts.zoom} data-part="zoom" aria-label={t('ispa.lightbox.zoom', 'Zoom')} aria-pressed={zoom > 1} onClick={() => setZoom(nextZoom(zoom))}>
              <Icon className={parts.icon} d={ZOOM} />
            </button>
            {list.length > 1 && (
              <>
                <button type="button" className={parts.previous} data-part="previous" aria-label={t('ispa.lightbox.prev', 'Previous image')} onClick={() => move(-1)}>
                  <Icon className={parts.icon} d={PREVIOUS} />
                </button>
                <button type="button" className={parts.next} data-part="next" aria-label={t('ispa.lightbox.next', 'Next image')} onClick={() => move(1)}>
                  <Icon className={parts.icon} d={NEXT} />
                </button>
              </>
            )}
            {item && (
              <div className={parts.stage} data-part="stage" onPointerDown={onDown} onPointerUp={onUp} onPointerMove={onMove}>
                <img
                  key={current}
                  className={parts.image}
                  src={item.src}
                  alt={item.alt}
                  style={{ scale: String(zoom), transformOrigin: origin }}
                  draggable={false}
                  data-part="image"
                  onClick={onImageClick}
                />
              </div>
            )}
            {item?.caption && (
              <p className={parts.caption} data-part="caption">
                {item.caption}
              </p>
            )}
            {current !== null && (
              <p className={parts.counter} data-part="counter">
                {t('ispa.lightbox.counter', '{n} of {total}').replace('{n}', String(current + 1)).replace('{total}', String(list.length))}
              </p>
            )}
          </div>
        </dialog>
      )}
    </div>
  )
}
