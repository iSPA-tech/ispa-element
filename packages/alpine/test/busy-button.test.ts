import { afterEach, describe, expect, it, vi } from 'vitest'
import { busySubmitCases } from '../../core/test/busy-submit-cases.ts'
import { mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

it('stops the press of a loading button and the submit of its form, and lets the presses of the others through', async () => {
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
  // The press of the other submit button arrives, but the form is not sent while one of its submit buttons is loading.
  expect(submit).not.toHaveBeenCalled()
  // Busy but not inactive, as a toggle button is: its own script decides.
  host.querySelector<HTMLElement>('#toggle')!.click()
  expect(pressed).toHaveBeenCalledTimes(2)
})

describe('the form of a loading submit button', () => busySubmitCases(() => mount('')))
