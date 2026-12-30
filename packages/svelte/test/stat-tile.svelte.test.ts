// @vitest-environment jsdom
import { mount } from 'svelte'
import { expect, it } from 'vitest'
import { IStatTile } from '../src/index.ts'

it('draws the currency sign on the side the locale writes it', () => {
  const draw = (props: Record<string, unknown>) => {
    document.body.innerHTML = ''
    mount(IStatTile, { target: document.body, props: { format: 'currency', ...props } as never })
    return document.querySelector('.ispa-stat-tile__value')!.textContent!.replace(/\s/g, '')
  }
  expect(draw({ value: 187268, currency: 'USD' })).toBe('$187,268')
  expect(document.querySelector('.ispa-stat-tile__unit-before')!.textContent).toBe('$')
  expect(document.querySelector('.ispa-stat-tile__unit')).toBeNull()
  expect(draw({ value: -187268, currency: 'USD' })).toBe('-$187,268')
  expect(draw({ value: 1234, currency: 'VND', locale: 'vi-VN' })).toBe('1.234₫')
  expect(document.querySelector('.ispa-stat-tile__unit-before')).toBeNull()
})
