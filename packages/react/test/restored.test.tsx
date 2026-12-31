import { act, useState } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { ICheckbox, ICheckboxGroup, IChipGroup, IInput, IInputNumber, IRadio, IRadioGroup, ITextarea } from '../src'

// A browser that opens the page again puts values into the native controls and sends no event. The whole of it is in packages/gate/src/browser-lifecycle.spec.ts.
const OPTIONS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
let root: Root | undefined
afterEach(() => {
  act(() => root?.unmount())
  Reflect.deleteProperty(document, 'readyState')
  document.body.innerHTML = ''
})
function Held() {
  const [agree, setAgree] = useState(false)
  return (
    <form>
      <IInput name="title" showCount value="Old" onChange={() => {}} />
      <ITextarea name="notes" value="Old" onChange={() => {}} />
      <IInputNumber name="copies" value={1} />
      <ICheckbox name="agree" checked={agree} onChange={(event) => setAgree(event.target.checked)}>Agree</ICheckbox>
      <IRadio name="one" value="x" checked={false} onChange={() => {}} />
      <ICheckboxGroup name="boxes" options={OPTIONS} value={['a']} />
      <IRadioGroup name="genre" options={OPTIONS} value="a" />
      <IChipGroup name="chip" label="Chip" options={OPTIONS} value="a" />
    </form>
  )
}
const Free = () => (
  <form>
    <IInput name="title" showCount defaultValue="Old" />
    <ICheckbox name="agree">Agree</ICheckbox>
    <IRadioGroup name="genre" options={OPTIONS} defaultValue="a" />
  </form>
)
const sent = () => [...new FormData(document.querySelector('form')!)].map((pair) => pair.join('=')).join('&')
const native = (selector: string) => document.querySelector<HTMLInputElement>(selector)!
/** As the browser does it: past the property that React puts on the element. */
function put(texts: Record<string, string>, boxes: string[]) {
  for (const [name, value] of Object.entries(texts)) Object.getOwnPropertyDescriptor(Object.getPrototypeOf(native(`[name="${name}"]`)), 'value')!.set!.call(native(`[name="${name}"]`), value)
  for (const box of boxes) Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'checked')!.set!.call(native(box), true)
}
function open(page: React.ReactElement, before = () => {}) {
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'interactive' })
  document.body.innerHTML = `<main>${renderToString(page)}</main>`
  before()
  act(() => void (root = hydrateRoot(document.querySelector('main')!, page)))
}
const show = () =>
  act(async () => {
    window.dispatchEvent(new Event('pageshow'))
    await new Promise((resolve) => setTimeout(resolve, 40))
  })

const HELD = 'title=Old&notes=Old&copies=1&boxes=a&genre=a&chip=a'
const NEW = [{ title: 'Newer', notes: 'Newer', copies: '7' }, ['[name="agree"]', '[name="one"]', '[name="boxes"][value="b"]', '[name="genre"][value="b"]', '[name="chip"][value="b"]']] as const

describe('a value that the browser put back', () => {
  it.each(['before', 'after'])('%s React started gives way to the value that the page holds', async (when) => {
    open(<Held />, when === 'before' ? () => put(NEW[0], [...NEW[1]]) : undefined)
    if (when === 'after') put(NEW[0], [...NEW[1]])
    await show()
    expect(sent()).toBe(HELD)
    // React still hears the next press.
    act(() => native('[name="agree"]').click())
    expect(native('[name="agree"]').checked).toBe(true)
    expect(sent()).toContain('agree=on')
  })

  it('stays in a field that the page does not hold, and is counted', async () => {
    open(<Free />)
    put({ title: 'Newer' }, ['[name="agree"]', '[name="genre"][value="b"]'])
    await show()
    expect(sent()).toBe('title=Newer&agree=on&genre=b')
    expect(document.querySelector('[data-part="count"]')!.textContent).toBe('5')
  })
})

describe('a page that nobody left', () => {
  const type = (input: HTMLInputElement, text: string) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  it('leaves a number alone that somebody types while React starts', async () => {
    function Page() {
      const [copies, setCopies] = useState<number | null>(1)
      return <><IInputNumber name="copies" value={copies} onChange={setCopies} /><output>{copies}</output></>
    }
    open(<Page />, () => {
      native('[name="copies"]').focus()
      put({ copies: '2' }, [])
    })
    await show()
    expect(native('[name="copies"]').value).toBe('2')
    act(() => type(native('[name="copies"]'), native('[name="copies"]').value + '5'))
    expect([native('[name="copies"]').value, document.querySelector('output')!.textContent]).toEqual(['25', '25'])
  })

  it('leaves the controls of the page in a card alone, and hands its element on', async () => {
    let group: HTMLElement | null = null
    let chips: HTMLElement | null = null
    const more = <><ICheckbox name="gift" defaultChecked /><input type="radio" name="speed" value="fast" defaultChecked /></>
    const props = { ref: (el: HTMLElement | null) => void (el && (group = el)) }
    const chip = { ref: (el: HTMLElement | null) => void (el && (chips = el)) }
    open(<form><IRadioGroup {...(props as object)} name="delivery" look="card" value="a" options={[{ value: 'a', label: 'A', extra: more }, { value: 'b', label: 'B' }]} /><IChipGroup {...(chip as object)} label="Chip" options={OPTIONS} /></form>)
    await show()
    expect(sent()).toBe('delivery=a&gift=on&speed=fast')
    expect([group!.getAttribute('role'), chips!.localName]).toEqual(['radiogroup', 'fieldset'])
  })
})
