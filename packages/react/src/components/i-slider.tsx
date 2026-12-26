'use client'

/*
 * What it does: Handle on a rail that chooses a number between a minimum and a maximum, by pointer or keyboard.
 * Needs: @ispa-tech/element-css/slider.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/slider
 */
import { bemClasses, ratioOf, sliderKey, sliderRecipe, valueAtRatio } from '@ispa-tech/element-core'
import { useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent } from 'react'
import { cx } from '../cx'
import { useGroupField } from '../field'

/** `className` and `style` go to the root; every other attribute goes to the handle, which is the slider. */
export interface ISliderProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onChange'> {
  value?: number
  /** Each new value, also while the pointer drags. */
  onChange?: (value: number) => void
  /** The pointer or the key that changed the value was released. */
  onChangeEnd?: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  /** A form sends the value under this name. */
  name?: string
}

export function ISlider({ value = 0, onChange, onChangeEnd, min = 0, max = 100, step = 1, disabled = false, name, tabIndex = 0, className, style, onKeyDown, onKeyUp, onBlur, ...rest }: ISliderProps) {
  const field = useGroupField(rest)
  const root = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLSpanElement>(null)
  const [dragging, setDragging] = useState(false)
  const pressed = useRef(false)
  // The value of the last change that has no end yet.
  const last = useRef<number | null>(null)
  // A value outside the range shows at the nearest end.
  const shown = Math.min(max, Math.max(min, value))
  const position = { '--slider-pos': `${ratioOf(shown, min, max) * 100}%` } as CSSProperties
  const { root: rootClass, parts } = bemClasses(sliderRecipe, { state: disabled ? 'disabled' : 'enabled' })

  function set(next: number) {
    if (next === value) return false
    last.current = next
    onChange?.(next)
    return true
  }
  function finish() {
    const done = last.current
    last.current = null
    if (done !== null) onChangeEnd?.(done)
  }
  function fromPointer(event: PointerEvent) {
    const rect = root.current!.getBoundingClientRect()
    return valueAtRatio(rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0, min, max, step)
  }
  function down(event: PointerEvent) {
    if (disabled || !root.current || event.button > 0) return
    pressed.current = true
    setDragging(true)
    // The pointer may leave the rail while it drags: the root keeps hearing it.
    root.current.setPointerCapture?.(event.pointerId)
    thumb.current?.focus({ preventScroll: true })
    event.preventDefault()
    const next = fromPointer(event)
    if (!set(next)) last.current = next
  }
  function move(event: PointerEvent) {
    if (pressed.current) set(fromPointer(event))
  }
  function up() {
    if (!pressed.current) return
    pressed.current = false
    setDragging(false)
    // A press ends with a value also when it changed nothing.
    last.current ??= shown
    finish()
  }
  function keyDown(event: KeyboardEvent<HTMLSpanElement>) {
    onKeyDown?.(event)
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return
    const next = sliderKey(event.key, shown, min, max, step)
    if (next === null) return
    event.preventDefault()
    set(next)
  }

  return (
    <div
      ref={root}
      className={cx(rootClass, className)}
      style={style}
      data-dragging={dragging ? '' : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <span className={parts.rail} data-part="rail" />
      <span className={parts.track} style={position} data-part="track" />
      <span
        role="slider"
        tabIndex={disabled ? undefined : tabIndex}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={shown}
        aria-orientation="horizontal"
        aria-disabled={disabled || undefined}
        aria-invalid={field.invalid}
        {...rest}
        {...field.aria}
        ref={thumb}
        className={parts.handle}
        style={position}
        data-part="handle"
        onKeyDown={keyDown}
        onKeyUp={(event) => {
          onKeyUp?.(event)
          if (!pressed.current) finish()
        }}
        onBlur={(event) => {
          onBlur?.(event)
          if (!pressed.current) finish()
        }}
      >
        <span className={parts.tooltip} aria-hidden="true" data-part="tooltip">
          {shown}
        </span>
      </span>
      {name && <input type="hidden" name={name} value={shown} disabled={disabled} />}
    </div>
  )
}
