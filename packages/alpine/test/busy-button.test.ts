import { afterEach, expect, it, vi } from 'vitest'
import { mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

it('stops the press and the submit of a loading button, and lets the others through', async () => {
  const host = await mount(`<form><button type="submit" aria-disabled="true" aria-busy="true"><span>Save</span></button><button type="submit" id="ready">Go</button><button type="button" id="toggle" aria-busy="true">Like</button></form>`)
  const form = host.querySelector('form')!
  const submit = vi.fn((event: Event) => event.preventDefault())
  form.addEventListener('submit', submit)
  const pressed = vi.fn()
  host.querySelectorAll('button').forEach((el) => el.addEventListener('click', pressed))

  host.querySelector<HTMLElement>('span')!.click()
  expect(pressed).not.toHaveBeenCalled()
  expect(submit).not.toHaveBeenCalled()

  host.querySelector<HTMLElement>('#ready')!.click()
  expect(submit).toHaveBeenCalledTimes(1)
  // Busy but not inactive, as a toggle button is: its own script decides.
  host.querySelector<HTMLElement>('#toggle')!.click()
  expect(pressed).toHaveBeenCalledTimes(2)
})
