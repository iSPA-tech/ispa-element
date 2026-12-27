import { expose, how } from './focus-return.ts'

/** The page script for plain HTML and Astro: the dialogs `#dialog` and `#save`, the panel `#panel` and the area `#area`. */
export function bindFocusReturn(): void {
  const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const [dialog, save] = [byId<HTMLDialogElement>('dialog'), byId<HTMLDialogElement>('save')]
  const area = byId('area')
  const draw = () => {
    area.innerHTML = '<button type="button" commandfor="save" command="show-modal">Inside</button>'
  }
  draw()
  const load = (on: boolean) => {
    if (how() === 'spin') area.inert = on
    else if (how() === 'disabled') area.querySelector('button')!.disabled = on
    else if (on) area.innerHTML = '<p>Loading</p>'
    else draw()
  }
  byId('close-and-open').addEventListener('click', () => {
    byId('panel').hidePopover()
    dialog.showModal()
  })
  byId('open-over').addEventListener('click', () => dialog.showModal())
  byId('question').addEventListener('click', () => dialog.showModal())
  dialog.querySelector('[data-ok]')!.addEventListener('click', () => dialog.close())
  save.querySelector('[data-ok]')!.addEventListener('click', () => {
    save.close()
    load(true)
  })
  expose({ load })
}
