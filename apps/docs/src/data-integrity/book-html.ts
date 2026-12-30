import './styles.ts'
import { busyWhileSent, date, number, select, slider, switched } from './html-parts.ts'

export default function mount(target: HTMLElement, sent: string): void {
  target.innerHTML = `
    <form action="${sent}" method="post" target="sink" aria-label="Book">
      <div><button type="submit" class="ispa-button">Save</button> <button type="reset">Reset</button></div>
      <div><label>Title <input name="title" value="Dune"></label></div>
      <div>${number('copies', '0', 'Copies')}</div>
      <div>${switched('lent', false, 'Lent')}</div>
      <div>${slider('score', '20', 'Score')}</div>
      <div>${select('shelf', 'b', 'Shelf')}</div>
      ${date('due', '2026-01-15', 'Due')}
    </form>`
  busyWhileSent(target.querySelector('form')!)
}
