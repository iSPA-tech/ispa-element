import type { Cases } from '../cases.ts'

const button = ['IButton', { variant: 'primary', size: 'md', type: 'submit', children: 'Sign up' }] as [string, Record<string, unknown>]
export default {
  basic: { same: [['IInput', { size: 'md', full: true, id: 'mail', type: 'email', name: 'contact[email]', value: '', autocomplete: 'email', required: true }], button] },
  error: { shop: { form: { email: 'an@', errors: { translated_fields: { email: 'email' }, messages: { email: 'is invalid' } } } }, settings: { center: true } },
  thanks: { shop: { form: { 'posted_successfully?': true } }, same: [['IAlert', { variant: 'success', children: 'Thank you. You are on the list.' }]] },
  dark: { settings: { scheme: 'dark', accent: '#f5a623' } },
} satisfies Cases
