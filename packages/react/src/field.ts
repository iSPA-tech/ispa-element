'use client'

// What the form controls share: what a form item tells the control inside it, and a few hooks of a native control.
import { onRestored } from '@ispa-tech/element-core'
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type Ref, type RefObject } from 'react'

export interface FieldContextValue {
  /** The id the item's label points at. */
  id: string
  labelId?: string
  describedBy?: string
  status?: string
  required?: boolean
  /** A group has no one control to point at, so the item's label names it instead. Returns the undo. */
  group: () => () => void
}

/** `null` shields what is inside a component from the item around it. */
export const FieldContext = createContext<FieldContextValue | null>(null)

const ids = (...list: Array<string | undefined>) => list.filter(Boolean).join(' ') || undefined

interface OwnAria {
  id?: string
  status?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false' | 'grammar' | 'spelling'
  'aria-required'?: boolean | 'true' | 'false'
}

/** The attributes of a control, its own first, then those of the form item around it. */
export function useField(own: OwnAria) {
  const item = useContext(FieldContext)
  const status = own.status || item?.status
  return {
    status,
    labelId: item?.labelId,
    aria: {
      id: own.id ?? item?.id,
      'aria-describedby': ids(own['aria-describedby'], item?.describedBy),
      'aria-invalid': own['aria-invalid'] ?? (status === 'error' || undefined),
      'aria-required': own['aria-required'] ?? (item?.required || undefined),
    },
  }
}

/** The same for a group, or another element a `<label for>` cannot name: the page's own name wins, else the item's label names it. */
export function useGroupField(own: OwnAria & { 'aria-label'?: string; 'aria-labelledby'?: string }) {
  const item = useContext(FieldContext)
  const group = item?.group
  useEffect(() => group?.(), [group])
  const status = own.status || item?.status
  return {
    invalid: status === 'error' || undefined,
    required: item?.required || undefined,
    aria: {
      id: own.id ?? item?.id,
      'aria-labelledby': own['aria-labelledby'] ?? (own['aria-label'] ? undefined : item?.labelId),
      'aria-describedby': ids(own['aria-describedby'], item?.describedBy),
    },
  }
}

export const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** One ref of our own that also fills the ref of the page. */
export function useForwarded<T>(ref: Ref<T>): [RefObject<T | null>, (node: T | null) => void] {
  const own = useRef<T | null>(null)
  const latest = useRef(ref)
  useBrowserLayoutEffect(() => {
    if (latest.current === ref) return
    latest.current = ref
    assign(ref, own.current)
  })
  const [set] = useState(() => (node: T | null) => {
    own.current = node
    assign(latest.current, node)
  })
  return [own, set]
}
function assign<T>(ref: Ref<T>, node: T | null) {
  if (typeof ref === 'function') ref(node)
  else if (ref) ref.current = node
}

/** Call `fn` after the form around `el` was reset, when the controls have their first values again. */
export function useFormReset(el: RefObject<HTMLElement | null>, fn: () => void) {
  const latest = useRef(fn)
  useBrowserLayoutEffect(() => void (latest.current = fn))
  useEffect(() => {
    const onReset = (event: Event) => {
      if (event.target !== el.current?.closest('form')) return
      setTimeout(() => !event.defaultPrevented && latest.current())
    }
    document.addEventListener('reset', onReset)
    return () => document.removeEventListener('reset', onReset)
  }, [el])
}

/**
 * Call `put` with the native controls in `el` that a browser put its own values into when it opened the page again: when React takes the HTML of a
 * server over (then with all of them, for it cannot be told), and until the page is shown. A page that is opened in the ordinary way has none. A control whose value the page holds writes that value back, so what is shown and sent is what the
 * page has; a control without one is read again.
 */
export function useRestored(el: RefObject<HTMLElement | null>, put: (changed: Element[]) => void) {
  const latest = useRef(put)
  useBrowserLayoutEffect(() => void (latest.current = put))
  useEffect(() => (el.current ? onRestored(el.current, (changed) => latest.current(changed), true) : undefined), [el])
}
/** The same for boxes and radios: `isChecked` says what the page holds for one, or nothing when the page does not hold it, or it is no control of this component. */
export function useRestoredBoxes(el: RefObject<HTMLElement | null>, isChecked: (input: HTMLInputElement) => boolean | undefined) {
  useRestored(el, (changed) => {
    for (const input of changed as HTMLInputElement[]) {
      const on = isChecked(input)
      if (on !== undefined && input.checked !== on) input.checked = on
    }
  })
}

/** The text of a native field, for what is drawn beside it: a count or a clear button. The field itself stays the page's. */
export function useFieldText(el: RefObject<HTMLInputElement | HTMLTextAreaElement | null>, value: unknown, defaultValue: unknown) {
  const [text, setText] = useState(() => String(value ?? defaultValue ?? ''))
  const read = () => el.current && setText(el.current.value)
  // After every render: a form library writes the element through its ref, without an event.
  useBrowserLayoutEffect(() => void read())
  useFormReset(el, read)
  // A person who types while React starts has the field: nothing is written to it.
  useRestored(el, () => {
    const own = String(value ?? '')
    if (value !== undefined && el.current && el.current !== document.activeElement && el.current.value !== own) el.current.value = own
    read()
  })
  return [value === undefined ? text : String(value ?? ''), setText] as const
}

const Segmenter = (Intl as unknown as { Segmenter?: new () => { segment(text: string): Iterable<unknown> } }).Segmenter
/** The number of characters as a person counts them. */
export const countText = (text: string, max?: number) => {
  const length = Array.from(Segmenter ? new Segmenter().segment(text) : text).length
  return max === undefined ? String(length) : `${length} / ${max}`
}
