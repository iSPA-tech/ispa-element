import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { IPasswordStrength, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const mountIt = (props: Record<string, unknown> = {}) =>
  mount(IPasswordStrength, { props, attachTo: document.body, global: { plugins: [IspaElement] } })
const level = (w: ReturnType<typeof mountIt>) => w.get('[data-part="level"]')
const tones = (w: ReturnType<typeof mountIt>) => w.findAll('[data-part="fill"]').map((el) => el.attributes('data-tone'))
const rows = (w: ReturnType<typeof mountIt>) => w.findAll('[data-part="rule"]')

describe('IPasswordStrength', () => {
  it('with an empty value: four empty segments and an empty live level word', () => {
    const w = mountIt()
    expect(w.attributes('data-level')).toBe('0')
    expect(level(w).attributes('aria-live')).toBe('polite')
    expect(level(w).text()).toBe('')
    expect(tones(w)).toEqual(['off', 'off', 'off', 'off'])
    expect(w.findAll('[data-part="segment"]')).toHaveLength(4)
    expect(w.get('[data-part="meter"]').attributes('aria-hidden')).toBe('true')
  })

  it('names itself from the string and shows the five rules with their strings', () => {
    const w = mountIt()
    expect(w.get('[data-part="label"]').text()).toBe('Password strength')
    expect(rows(w).map((r) => r.attributes('data-rule'))).toEqual(['length', 'lower', 'upper', 'number', 'symbol'])
    expect(rows(w)[0]!.text()).toContain('At least 8 characters')
    expect(rows(w)[1]!.text()).toContain('A lowercase letter')
    expect(rows(w)[4]!.text()).toContain('A symbol')
    expect(rows(w).every((r) => r.attributes('data-met') === 'false')).toBe(true)
  })

  it('a visually hidden word says met or not met for every rule, so colour is not the only signal', () => {
    const w = mountIt({ value: 'a' })
    const lower = w.get('[data-rule="lower"]')
    expect(lower.attributes('data-met')).toBe('true')
    expect(lower.text()).toContain('met')
    expect(w.get('[data-rule="upper"]').text()).toContain('not met')
  })

  it('minLength feeds the length rule and its text', () => {
    const w = mountIt({ value: 'abcd', minLength: 4 })
    expect(w.get('[data-rule="length"]').attributes('data-met')).toBe('true')
    expect(w.get('[data-rule="length"]').text()).toContain('At least 4 characters')
  })

  it('weak, fair, good and strong fill the segments in danger, warning, warning and success', async () => {
    const w = mountIt({ value: 'aaaaaaaa' })
    expect(level(w).text()).toBe('Weak')
    expect(tones(w)).toEqual(['danger', 'off', 'off', 'off'])
    await w.setProps({ value: 'Aaaaaaaa' })
    expect(level(w).text()).toBe('Fair')
    expect(tones(w)).toEqual(['warning', 'warning', 'off', 'off'])
    await w.setProps({ value: 'Aaaaaaa1' })
    expect(level(w).text()).toBe('Good')
    expect(tones(w)).toEqual(['warning', 'warning', 'warning', 'off'])
    await w.setProps({ value: 'Aaaaaa1!' })
    expect(level(w).text()).toBe('Strong')
    expect(tones(w)).toEqual(['success', 'success', 'success', 'success'])
  })

  it('a non-empty value that meets one rule is Weak, not empty', () => {
    const w = mountIt({ value: 'a' })
    expect(level(w).text()).toBe('Weak')
    expect(tones(w)).toEqual(['danger', 'off', 'off', 'off'])
  })

  it('stays Weak while the length rule fails, however many other rules pass', () => {
    const w = mountIt({ value: 'Aa1!' })
    expect(level(w).text()).toBe('Weak')
  })

  it('a value of only spaces does not crash and is Weak', () => {
    const w = mountIt({ value: '          ' })
    expect(level(w).text()).toBe('Weak')
    expect(w.get('[data-rule="lower"]').attributes('data-met')).toBe('false')
  })

  it('Vietnamese letters with diacritics count as lower and upper case', () => {
    const w = mountIt({ value: 'Mậtkhẩu1!' })
    expect(level(w).text()).toBe('Strong')
    expect(w.get('[data-rule="upper"]').attributes('data-met')).toBe('true')
    expect(w.get('[data-rule="lower"]').attributes('data-met')).toBe('true')
  })

  it('rules limits the rows but the level still counts all five rules', () => {
    const w = mountIt({ value: 'Aaaaaa1!', rules: ['length', 'symbol'] })
    expect(rows(w).map((r) => r.attributes('data-rule'))).toEqual(['length', 'symbol'])
    expect(level(w).text()).toBe('Strong')
  })

  it('id goes on the root so an input can describe itself with it', () => {
    expect(mountIt({ id: 'pw-hint' }).attributes('id')).toBe('pw-hint')
  })

  it('follows the input named by for', async () => {
    document.body.innerHTML = '<input id="pw" type="password" value="">'
    const w = mountIt({ for: 'pw' })
    const input = document.getElementById('pw') as HTMLInputElement
    expect(level(w).text()).toBe('')
    input.value = 'Aaaaaa1!'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await w.vm.$nextTick()
    expect(level(w).text()).toBe('Strong')
    input.value = ''
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await w.vm.$nextTick()
    expect(level(w).text()).toBe('')
  })

  it('does not crash when for names no input', () => {
    expect(() => mountIt({ for: 'missing' })).not.toThrow()
  })

  it('matches its contract', () => {
    expectContract(IPasswordStrength, 'password-strength')
  })
})
