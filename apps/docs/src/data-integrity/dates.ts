import { formatDate, parseDate } from '@ispa-tech/element-core'

export const day = (text: string) => parseDate(text, 'YYYY-MM-DD')
export const moment = (text: string) => parseDate(text, 'YYYY-MM-DD HH:mm')
export const clock = (text: string) => parseDate(text, 'HH:mm')

type Loan = { title: string; due: Date | null; period: [Date | null, Date | null] | null; at: Date | null }
export const first = (): Loan => ({ title: 'Loan', due: day('2026-01-15'), period: [moment('2026-01-10 08:00'), moment('2026-01-20 17:00')], at: clock('09:00') })
/** What the page sends for its dates, in the time zone of the browser. */
export const written = ({ title, due, period, at }: Loan) => ({
  title,
  due: due && formatDate(due, 'YYYY-MM-DD'),
  period: period && period.map((one) => one && formatDate(one, 'YYYY-MM-DD HH:mm')),
  at: at && formatDate(at, 'HH:mm'),
})
