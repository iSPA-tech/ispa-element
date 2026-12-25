import type { Cases } from '../cases.ts'

export default {
  basic: { same: [['ICopyButton', { value: 'WELCOME10', variant: 'primary', size: 'md', label: 'Copy the code', copiedLabel: 'Copied', failedLabel: 'Copy failed, select the code' }]] },
  center: { settings: { center: true, code: ' TET2027 ', text: '<p>For orders above $50, until the end of the month.</p>' } },
  nothing: { settings: { code: '' }, empty: true },
} satisfies Cases
