// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ICountdown, IDrawer, IConfirm, IModal, IRate, ISegmented, ISlider, ISwitch, IThemeSwitch, IToast, confirm, message } from '../src'
import { openDialogs } from '../src/confirm'
import { toastQueue } from '../src/toast'

const src = path.resolve(import.meta.dirname, '../src')
const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file) && file !== 'index.ts')
const source = (file: string) => readFileSync(path.join(src, file), 'utf8')
// What a server component cannot do: keep a state, read a context, take a ref, hear an event.
const needsBrowser = /\buse(?:State|Ref|Id|Effect|LayoutEffect|Callback|Memo|Context|IspaConfig|Field|GroupField)\(|createContext|forwardRef|\bon[A-Z]\w+=\{/

describe('server components', () => {
  it.each(files)('%s says where it runs', (file) => {
    expect(source(file).startsWith("'use client'")).toBe(needsBrowser.test(source(file)))
  })
  it('has components without a script', () => {
    const plain = files.filter((file) => file.startsWith('components/') && !source(file).startsWith("'use client'"))
    expect(plain.map((file) => path.basename(file, '.tsx')).sort()).toEqual(['i-badge-count', 'i-card', 'i-divider', 'i-result', 'i-statistic'])
  })
})

describe('on a server', () => {
  it('leaves an open drawer and dialog to the browser', () => {
    expect(renderToString(createElement(IDrawer, { open: true, title: 'Order' }, 'Text'))).toBe('')
    expect(() => renderToString(createElement(IModal, { open: true, title: 'Order' }, 'Text'))).not.toThrow()
  })
  it('leaves the hosts of messages and questions to the browser, and raises nothing', () => {
    message.success('Saved')
    confirm({ title: 'Delete?' })
    expect(renderToString(createElement('div', null, createElement(IToast), createElement(IConfirm)))).toBe('<div></div>')
    const waiting: unknown[] = []
    toastQueue().subscribe((list) => void waiting.push(...list))()
    expect([waiting, openDialogs()]).toEqual([[], []])
  })
  it('draws a theme switch the same for everyone', () => {
    const html = renderToString(createElement(IThemeSwitch))
    expect(html.match(/aria-checked="true" aria-label="(\w+)"/)?.[1]).toBe('System')
    expect(renderToString(createElement(IThemeSwitch, { variant: 'toggle' }))).toContain('aria-pressed="false"')
  })
  it('writes the date of a countdown in UTC, for a reader in any time zone', () => {
    expect(renderToString(createElement(ICountdown, { to: '2027-01-15T23:30:00+07:00' }))).toContain('Jan 15, 2027, 04:30 PM UTC')
  })
  it('gives a form the values of controls that are not native', () => {
    const html = renderToString(
      createElement('form', null,
        createElement(ISwitch, { name: 'news', value: true }),
        createElement(ISwitch, { name: 'calls', value: false }),
        createElement(ISlider, { name: 'volume', value: 40 }),
        createElement(IRate, { name: 'score', value: 4 }),
        createElement(ISegmented, { name: 'view', value: 'week', options: [{ label: 'Day', value: 'day' }, { label: 'Week', value: 'week' }] })),
    )
    expect([...html.matchAll(/type="hidden" name="(\w+)" value="(\w+)"/g)].map(([, name, value]) => `${name}=${value}`)).toEqual(['news=on', 'volume=40', 'score=4', 'view=week'])
  })
})
