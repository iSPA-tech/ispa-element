import { afterEach, beforeEach, expect, it } from 'vitest'

/**
 * What every adapter with plain markup promises about a loading submit button and its form. `ready` puts the behaviour on the page.
 * jsdom does not send a form on Enter: as a browser does, the test clicks the first submit button of the form.
 */
export function busySubmitCases(ready: () => unknown): void {
  let sent: string[] = []
  const record = (event: Event) => {
    event.preventDefault()
    sent.push((event.target as HTMLFormElement).id)
  }
  const get = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T
  const send = (id: string) => get<HTMLFormElement>(id).requestSubmit()
  const setBusy = (el: Element, on: boolean) => {
    for (const name of ['aria-busy', 'aria-disabled']) {
      if (on) el.setAttribute(name, 'true')
      else el.removeAttribute(name)
    }
  }

  beforeEach(async () => {
    await ready()
    sent = []
    document.body.innerHTML = `
      <form id="post"><input name="title"><button id="draft">Draft</button><button type="submit" class="ispa-button" id="publish">Publish</button></form>
      <form id="search"><button id="find">Find</button><button type="submit" form="profile" class="ispa-button" id="save">Save</button></form>
      <form id="profile"><input name="name"></form>`
    document.body.addEventListener('submit', record)
  })
  afterEach(() => {
    document.body.removeEventListener('submit', record)
    document.body.innerHTML = ''
  })

  it('a double click sends the form once', () => {
    get('publish').addEventListener('click', () => setBusy(get('publish'), true))
    get('publish').click()
    get('publish').click()
    expect(sent).toEqual(['post'])
  })

  it('Enter in a field does not send the form while a later submit button is loading', () => {
    setBusy(get('publish'), true)
    get('post').querySelector<HTMLButtonElement>('button')!.click()
    expect(sent).toEqual([])
  })

  it('a second submit button does not send the form', () => {
    setBusy(get('draft'), true)
    get('publish').click()
    expect(sent).toEqual([])
  })

  it('requestSubmit() does not send the form', () => {
    setBusy(get('publish'), true)
    send('post')
    expect(sent).toEqual([])
  })

  it('leaves another form on the page alone', () => {
    setBusy(get('publish'), true)
    get('find').click()
    send('profile')
    expect(sent).toEqual(['search', 'profile'])
  })

  it('a button with the form attribute stops only the form it names, not the one around it', () => {
    setBusy(get('save'), true)
    send('profile')
    expect(sent).toEqual([])
    get('find').click()
    expect(sent).toEqual(['search'])
  })

  it('the form can be sent again as soon as loading ends', () => {
    setBusy(get('publish'), true)
    send('post')
    // Also in the task of a click that began while the button was loading.
    get('publish').click()
    setBusy(get('publish'), false)
    send('post')
    expect(sent).toEqual(['post'])
  })

  it('the form can be sent again as soon as the loading button is gone', () => {
    setBusy(get('publish'), true)
    send('post')
    get('publish').remove()
    send('post')
    expect(sent).toEqual(['post'])
  })

  it('the click whose own handler turns loading on still sends the form, once', async () => {
    get('publish').addEventListener('click', () => setBusy(get('publish'), true))
    get('publish').click()
    expect(sent).toEqual(['post'])
    // The click is over, and the button is still loading.
    await new Promise((resolve) => setTimeout(resolve, 5))
    send('post')
    expect(sent).toEqual(['post'])
  })

  it('a loading button that arrives in the task of a click counts too', () => {
    get('find').click()
    get('profile').insertAdjacentHTML('beforeend', '<button aria-busy="true">Send</button>')
    send('profile')
    expect(sent).toEqual(['search'])
  })

  it('a busy button that does not submit is not a reason to stop the form', () => {
    get('post').insertAdjacentHTML('beforeend', '<button type="button" aria-busy="true">Like</button>')
    send('post')
    expect(sent).toEqual(['post'])
  })
}
