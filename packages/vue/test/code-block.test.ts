import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ICodeBlock, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const items = [
  { label: 'npm', code: 'npm install @ispa-tech/element-vue' },
  { label: 'pnpm', code: 'pnpm add @ispa-tech/element-vue' },
  { label: 'yarn', code: 'yarn add @ispa-tech/element-vue\nyarn dev' },
]
const writeText = vi.fn()

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined)
  Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
  vi.stubGlobal('navigator', { clipboard: { writeText } })
})
afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  document.body.innerHTML = ''
})

const mountIt = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  mount(ICodeBlock, { props, slots, attachTo: document.body, global: { plugins: [IspaElement], stubs: { IIcon: true } } })
const tabs = (w: ReturnType<typeof mountIt>) => w.findAll('[role="tab"]')
const panels = (w: ReturnType<typeof mountIt>) => w.findAll('[data-part="panel"]')

describe('ICodeBlock', () => {
  it('a single block shows its code as text, with the language label and a copy button, and no tabs', () => {
    const w = mountIt({ code: 'echo "hi"', language: 'bash' })
    expect(w.find('[role="tablist"]').exists()).toBe(false)
    expect(w.get('[data-part="language"]').text()).toBe('bash')
    expect(w.get('pre code').text()).toBe('echo "hi"')
    expect(w.find('[role="tabpanel"]').exists()).toBe(false)
    expect(w.get('[data-part="header"] button').text()).toBe('Copy')
  })

  it('without a language, copy button or tabs there is no header', () => {
    const w = mountIt({ code: 'x', copy: false })
    expect(w.find('[data-part="header"]').exists()).toBe(false)
    expect(w.get('pre').text()).toBe('x')
  })

  it('code is never read as HTML', () => {
    const w = mountIt({ code: '<script>alert(1)</script> & <b>' })
    expect(w.find('script').exists()).toBe(false)
    expect(w.get('code').text()).toBe('<script>alert(1)</script> & <b>')
  })

  it('items become tabs; the first one is chosen and the tab bar has the language as its name', () => {
    const w = mountIt({ items, language: 'bash' })
    expect(w.get('[role="tablist"]').attributes('aria-label')).toBe('bash')
    expect(tabs(w).map((t) => t.text())).toEqual(['npm', 'pnpm', 'yarn'])
    expect(tabs(w).map((t) => t.attributes('aria-selected'))).toEqual(['true', 'false', 'false'])
    expect(tabs(w).map((t) => t.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
  })

  it('without a language the tab bar is named by the string', () => {
    expect(mountIt({ items }).get('[role="tablist"]').attributes('aria-label')).toBe('Code')
  })

  it('items win over code', () => {
    const w = mountIt({ items, code: 'ignored' })
    expect(w.text()).not.toContain('ignored')
  })

  it('every panel is in the page, in one grid cell; only the chosen one is visible and exposed', () => {
    const w = mountIt({ items })
    expect(panels(w)).toHaveLength(3)
    panels(w).forEach((p) => expect(p.classes()).toContain('[grid-area:1/1]'))
    expect(panels(w).map((p) => p.classes().includes('invisible'))).toEqual([false, true, true])
    expect(panels(w).map((p) => p.attributes('aria-hidden'))).toEqual([undefined, 'true', 'true'])
    expect(panels(w).map((p) => p.attributes('role'))).toEqual(['tabpanel', 'tabpanel', 'tabpanel'])
    expect(panels(w).map((p) => p.attributes('inert') !== undefined)).toEqual([false, true, true])
    const tab = tabs(w)[1]!
    expect(panels(w)[1]!.attributes('aria-labelledby')).toBe(tab.attributes('id'))
    expect(tab.attributes('aria-controls')).toBe(panels(w)[1]!.attributes('id'))
  })

  it('a click chooses a tab and swaps which panel is visible', async () => {
    const w = mountIt({ items })
    await tabs(w)[2]!.trigger('click')
    expect(tabs(w).map((t) => t.attributes('aria-selected'))).toEqual(['false', 'false', 'true'])
    expect(panels(w).map((p) => p.classes().includes('invisible'))).toEqual([true, true, false])
  })

  it('arrow keys, Home and End choose the tab as they move the focus, and wrap', async () => {
    const w = mountIt({ items })
    await tabs(w)[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(tabs(w)[1]!.attributes('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(tabs(w)[1]!.element)
    await tabs(w)[1]!.trigger('keydown', { key: 'End' })
    expect(tabs(w)[2]!.attributes('aria-selected')).toBe('true')
    await tabs(w)[2]!.trigger('keydown', { key: 'ArrowRight' })
    expect(tabs(w)[0]!.attributes('aria-selected')).toBe('true')
    await tabs(w)[0]!.trigger('keydown', { key: 'ArrowLeft' })
    expect(tabs(w)[2]!.attributes('aria-selected')).toBe('true')
    await tabs(w)[2]!.trigger('keydown', { key: 'Home' })
    expect(tabs(w)[0]!.attributes('aria-selected')).toBe('true')
  })

  it('the copy button copies the code of the tab that is shown', async () => {
    const w = mountIt({ items })
    await tabs(w)[2]!.trigger('click')
    await w.get('[data-part="header"] button:not([role="tab"])').trigger('click')
    await Promise.resolve()
    expect(writeText).toHaveBeenCalledWith('yarn add @ispa-tech/element-vue\nyarn dev')
  })

  it('copy off leaves the header without the button', () => {
    expect(mountIt({ items, copy: false }).find('[data-part="header"] button:not([role="tab"])').exists()).toBe(false)
  })

  it('long lines scroll by default and break with wrap', () => {
    expect(mountIt({ code: 'x' }).get('pre').classes()).toContain('overflow-x-auto')
    expect(mountIt({ code: 'x' }).get('pre').classes()).toContain('whitespace-pre')
    const wrapped = mountIt({ code: 'x', wrap: true }).get('pre').classes()
    expect(wrapped).toContain('whitespace-pre-wrap')
    expect(wrapped).not.toContain('overflow-x-auto')
  })

  it('the code area can be reached by keyboard so a long line can be scrolled', () => {
    expect(mountIt({ code: 'x' }).get('pre').attributes('tabindex')).toBe('0')
  })

  it('a panel slot replaces the text of that panel only', () => {
    const w = mountIt({ items }, { 'panel-1': '<span data-testid="hl">highlighted</span>' })
    expect(w.get('[data-testid="hl"]').text()).toBe('highlighted')
    expect(panels(w)[0]!.text()).toBe('npm install @ispa-tech/element-vue')
  })

  describe('group', () => {
    it('restores the stored tab on load, by label', async () => {
      localStorage.setItem('ispa.code-block.pm', 'pnpm')
      const w = mountIt({ items, group: 'pm' })
      await Promise.resolve()
      expect(tabs(w)[1]!.attributes('aria-selected')).toBe('true')
    })

    it('a stored label that this block lacks changes nothing', async () => {
      localStorage.setItem('ispa.code-block.pm', 'bun')
      const w = mountIt({ items, group: 'pm' })
      await Promise.resolve()
      expect(tabs(w)[0]!.attributes('aria-selected')).toBe('true')
    })

    it('a choice is stored and the other blocks of the group follow', async () => {
      const a = mountIt({ items, group: 'pm' })
      const b = mountIt({ items: [{ label: 'yarn', code: 'yarn' }, { label: 'npm', code: 'npm' }], group: 'pm' })
      const c = mountIt({ items, group: 'other' })
      await tabs(a)[2]!.trigger('click')
      expect(localStorage.getItem('ispa.code-block.pm')).toBe('yarn')
      expect(tabs(b)[0]!.attributes('aria-selected')).toBe('true')
      expect(tabs(c)[0]!.attributes('aria-selected')).toBe('true')
      await tabs(b)[1]!.trigger('click')
      expect(tabs(a)[0]!.attributes('aria-selected')).toBe('true')
    })

    it('without a group nothing is stored', async () => {
      const w = mountIt({ items })
      await tabs(w)[1]!.trigger('click')
      expect(localStorage.length).toBe(0)
    })

    it('stops listening when it is removed', async () => {
      const a = mountIt({ items, group: 'pm' })
      const b = mountIt({ items, group: 'pm' })
      a.unmount()
      await expect(tabs(b)[2]!.trigger('click')).resolves.toBeUndefined()
    })
  })

  it('matches its contract', () => {
    expectContract(ICodeBlock, 'code-block')
  })
})

describe('ICodeBlock with fewer items than the chosen tab', () => {
  it('shows the last one as chosen', async () => {
    const items = [{ label: 'npm', code: 'a' }, { label: 'yarn', code: 'b' }]
    const w = mount(ICodeBlock, { props: { items }, global: { plugins: [IspaElement] } })
    await w.findAll('[data-part="tab"]')[1]!.trigger('click')
    await w.setProps({ items: items.slice(0, 1) })
    expect(w.get('[data-part="tab"]').attributes('aria-selected')).toBe('true')
    expect(w.get('[data-part="panel"]').attributes('aria-hidden')).toBeUndefined()
  })
})
