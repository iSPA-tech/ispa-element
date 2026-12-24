import { html, type Cases } from '../cases.ts'

const input = (id: string, attributes: string, error = '') =>
  html(
    `<span class="ispa-input ispa-input--md ispa-input--default ispa-input--full"><span class="ispa-input__field ispa-input__field--md ispa-input__field--default${error}"><input class="ispa-input__input" id="ispa-AbC123-${id}" ${attributes}></span></span>`,
  )
const area = html(
  '<span class="ispa-textarea ispa-textarea--default ispa-textarea--drag"><span class="ispa-textarea__field ispa-textarea__field--default"><textarea class="ispa-textarea__input ispa-textarea__input--drag" id="ispa-AbC123-body" name="contact[body]" rows="5" required></textarea></span></span>',
)
export default {
  basic: {
    same: [
      ['IFormItem', { label: 'Name', for: 'ispa-AbC123-name', children: input('name', 'type="text" name="contact[name]" value="" autocomplete="name"') }],
      ['IFormItem', { label: 'Email', for: 'ispa-AbC123-email', required: true, children: input('email', 'type="email" name="contact[email]" value="" autocomplete="email" required') }],
      ['IFormItem', { label: 'Message', for: 'ispa-AbC123-body', required: true, children: area }],
      ['IButton', { variant: 'primary', size: 'md', type: 'submit', children: 'Send' }],
    ],
  },
  error: {
    settings: { show_phone: true, text: '<p>We answer within one working day.</p>' },
    shop: { form: { name: 'An', email: 'an@', body: 'Hello', errors: { translated_fields: { email: 'email' }, messages: { email: 'is invalid' } } } },
    same: [
      ['IFormItem', { label: 'Name', for: 'ispa-AbC123-name', children: input('name', 'type="text" name="contact[name]" value="An" autocomplete="name"') }],
      ['IFormItem', {
        label: 'Email', for: 'ispa-AbC123-email', required: true, status: 'error', help: 'Email is invalid',
        children: input('email', 'type="email" name="contact[email]" value="an@" autocomplete="email" required aria-invalid="true" aria-describedby="ispa-AbC123-email-help"', ' ispa-input__field--error'),
      }],
      ['IFormItem', { label: 'Phone', for: 'ispa-AbC123-phone', children: input('phone', 'type="tel" name="contact[phone]" value="" autocomplete="tel"') }],
    ],
  },
  refused: { shop: { form: { errors: { messages: { form: 'Try again later.' } } } }, same: [['IAlert', { variant: 'danger', children: 'Try again later.' }]] },
  sent: { shop: { form: { 'posted_successfully?': true } }, same: [['IAlert', { variant: 'success', children: 'Thank you. We answer as soon as we can.' }]] },
} satisfies Cases
