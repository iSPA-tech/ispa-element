// A page with the tags of `@ispa-tech/element-html`, as a server writes it.
import { date, number, select, slider, switched } from '../data-integrity/html-parts.ts'
import { SENT } from './values.ts'

const radio = (name: string, value: string, label: string, on = false) => `<label><input type="radio" name="${name}" value="${value}"${on ? ' checked' : ''}> ${label}</label>`
export const html = `
  <form action="${SENT}" method="post" aria-label="Book">
    <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
    <p><label>Title <input name="title" value="Dune"></label></p>
    <p><label>Notes <textarea name="notes">Old</textarea></label></p>
    <p><label>Secret <input type="password" name="secret" autocomplete="current-password"></label></p>
    <p>${number('copies', '1', 'Copies')}</p>
    <p><label><input type="checkbox" name="agree"> Agree</label></p>
    <p>${radio('genre', 'novel', 'Novel', true)} ${radio('genre', 'essay', 'Essay')}</p>
    <div>${switched('lent', false, 'Lent')}</div>
    <div>${slider('score', '20', 'Score')}</div>
    <div>${select('shelf', 'a', 'Shelf')}</div>
    ${date('due', '2026-01-15', 'Due')}
    <ispa-tree class="ispa-tree" aria-label="Places"><ul>
      <li data-key="hue">Hue <input type="checkbox" name="places" value="hue" checked></li>
      <li data-key="hanoi">Hanoi <input type="checkbox" name="places" value="hanoi"></li>
    </ul></ispa-tree>
    <ispa-segmented class="ispa-segmented" role="radiogroup" aria-label="Side">
      <label class="ispa-segmented__option"><input type="radio" class="ispa-segmented__input" name="side" value="left" checked>Left</label>
      <label class="ispa-segmented__option"><input type="radio" class="ispa-segmented__input" name="side" value="right">Right side</label>
    </ispa-segmented>
  </form>`
