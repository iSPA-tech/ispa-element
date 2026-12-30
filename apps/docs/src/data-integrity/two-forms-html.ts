import './styles.ts'
import { busyWhileSent, number } from './html-parts.ts'

export default function mount(target: HTMLElement, sent: string): void {
  const item = (id: string, label: string, control: string) => `
    <div class="ispa-form-item"><label class="ispa-form-item__label" for="${id}">${label}</label>
      <div class="ispa-form-item__body"><div class="ispa-form-item__control">${control}</div><div class="ispa-form-item__help" id="${id}-help"></div></div></div>`
  target.innerHTML = [['First', '1', 'late'], ['', '2', 'lost']]
    .map(
      ([reason, copies, kind], i) => `
    <ispa-form><form action="${sent}" method="post" target="sink" aria-label="Form ${i + 1}">
      ${item(`reason-${i}`, 'Reason', `<input id="reason-${i}" name="reason" required data-value-missing="Say why" value="${reason}">`)}
      ${number('copies', copies!, 'Copies')}
      ${['late', 'lost'].map((one) => `<label><input type="radio" name="kind" value="${one}"${one === kind ? ' checked' : ''}> ${one === 'late' ? 'Late' : 'Lost'}</label>`).join('')}
      <button type="submit" class="ispa-button">Save</button>
    </form></ispa-form>`,
    )
    .join('')
  target.querySelectorAll('form').forEach(busyWhileSent)
}
