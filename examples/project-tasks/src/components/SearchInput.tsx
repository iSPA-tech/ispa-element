import { IInput } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

/** Searches while the person types. The address holds the applied text; the field follows Back and Forward. */
export function SearchInput({ value, label, placeholder, onSearch, className }: { value: string; label: string; placeholder: string; onSearch: (text: string) => void; className?: string }) {
  const [text, setText] = useState(value)
  const sent = useRef(value)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // The address changed by something other than this field: Back, Forward or "Clear filters".
  useEffect(() => {
    if (value === sent.current) return
    clearTimeout(timer.current)
    sent.current = value
    setText(value)
  }, [value])
  useEffect(() => () => clearTimeout(timer.current), [])

  function send(next: string) {
    clearTimeout(timer.current)
    if (next === sent.current) return
    sent.current = next
    onSearch(next)
  }
  function type(next: string) {
    setText(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => send(next), 250)
  }
  return (
    <IInput
      className={className}
      type="search"
      allowClear
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onChange={(event) => type(event.target.value)}
      onSearch={send}
      onBlur={() => send(text)}
    />
  )
}
