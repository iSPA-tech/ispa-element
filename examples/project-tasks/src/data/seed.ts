/**
 * The demo data. The team, the projects and every task are invented. Dates are relative to today, so the demo always has work that
 * is late and work that is due, and the same day gives the same data to everyone.
 */
import { addDays, now, today } from '../domain/dates'
import { reference } from '../domain/rules'
import type { Activity, Member, Priority, Project, ProjectStatus, Status, Task, Workspace } from '../domain/types'

/** The person who uses the demo. */
export const ME = 'm1'

const MEMBERS: Array<[string, string]> = [
  ['Mara Quillon', 'Project lead'],
  ['Teo Brandvik', 'Developer'],
  ['Nguyễn Thị Khánh Linh', 'Designer'],
  ['Inés Valdecantos', 'Editor'],
  ['Dev Okonjo-Reyes', 'Developer'],
  ['Phạm Gia Huy', 'Quality'],
]

/** Key, name, lead, status, first and last day from today, description. */
const PROJECTS: Array<[string, string, number, ProjectStatus, number, number, string]> = [
  ['WEB', 'Website renewal', 1, 'active', -48, 24, 'New structure and new pages for the public website. The old addresses keep working.'],
  ['APP', 'Field app 3.0', 2, 'active', -30, 45, 'The app for the visits at the customer: works without a network and sends when it is back.'],
  ['OPS', 'Move to the new office', 1, 'active', -20, 12, 'Everything that has to be ready before the first day at the new address.'],
  ['VN', 'Bản tiếng Việt cho trung tâm trợ giúp khách hàng', 3, 'active', -25, 30, 'Dịch và kiểm tra lại toàn bộ bài viết trợ giúp, ảnh chụp màn hình và email tự động.'],
  ['ES', 'Guía de bienvenida para nuevos clientes', 4, 'hold', -40, 60, 'Waiting for the final names of the plans.'],
  ['DATA', 'Monthly report without spreadsheets', 5, 'planned', 7, 75, 'One report that updates itself, in place of the four files that are put together by hand.'],
  ['SEC', 'Access review 2026', 6, 'completed', -90, -21, 'Who can open what, and who should not any more.'],
]

/** Project, title, person (0 is nobody), priority, status, due (`null` is no date), created, and the day it was done. All days from today. */
type Row = [string, string, number, Priority, Status, number | null, number, (number | null)?]
const TASKS: Row[] = [
  ['WEB', 'Agree on the page structure with sales and support', 1, 'high', 'done', -30, -47, -31],
  ['WEB', 'Collect the texts that stay', 4, 'normal', 'done', -26, -46, -25],
  ['WEB', 'Design the start page', 3, 'high', 'done', -18, -44, -19],
  ['WEB', 'Redirect the old addresses to the new pages', 2, 'urgent', 'progress', -3, -30],
  ['WEB', 'Write the page about prices', 4, 'high', 'review', -1, -28],
  ['WEB', 'Contact form: say what happens after sending', 2, 'normal', 'todo', 3, -21],
  ['WEB', 'Test the pages with a keyboard and a screen reader', 6, 'high', 'todo', 8, -21],
  ['WEB', 'Compress the pictures of the product pages', 5, 'low', 'todo', 14, -18],
  ['WEB', 'Pick photos for the team page', 3, 'low', 'review', 5, -15],
  ['WEB', 'Publish and watch the error log for a day', 0, 'high', 'todo', 23, -15],

  ['APP', 'Choose the storage for work without a network', 2, 'high', 'done', -20, -29, -21],
  ['APP', 'Send saved visits when the network is back', 2, 'urgent', 'progress', 2, -26],
  ['APP', 'Two people edit the same visit: decide what wins', 1, 'high', 'review', 0, -24],
  ['APP', 'Signature field is cut off on small phones', 5, 'high', 'progress', -2, -12],
  ['APP', 'Take several photos in one go', 5, 'normal', 'todo', 10, -20],
  ['APP', 'Dark colours for work at night', 3, 'low', 'todo', null, -20],
  ['APP', 'Battery use after eight hours in the field', 6, 'normal', 'todo', 17, -14],
  ['APP', 'Release notes for version 3.0', 4, 'normal', 'todo', 40, -9],
  ['APP', 'Search visits by street', 0, 'normal', 'todo', null, -8],

  ['OPS', 'Sign the contract for the network connection', 1, 'urgent', 'done', -10, -19, -12],
  ['OPS', 'Measure the meeting rooms', 5, 'normal', 'done', -9, -19, -9],
  ['OPS', 'Order desks and chairs', 1, 'high', 'progress', 1, -18],
  ['OPS', 'Tell customers and suppliers the new address', 4, 'high', 'todo', 4, -18],
  ['OPS', 'Label the network sockets', 2, 'normal', 'todo', 7, -12],
  ['OPS', 'Return the keys of the old office', 0, 'normal', 'todo', 12, -12],
  ['OPS', 'Plan for the plants', 3, 'low', 'todo', null, -6],

  ['VN', 'Lập bảng thuật ngữ dùng chung cho cả nhóm', 3, 'high', 'done', -15, -24, -16],
  ['VN', 'Dịch 20 bài viết được xem nhiều nhất', 3, 'high', 'progress', 5, -20],
  ['VN', 'Kiểm tra lại các email tự động gửi cho khách hàng sau khi đăng ký và khi quên mật khẩu', 6, 'normal', 'todo', 9, -16],
  ['VN', 'Chụp lại màn hình bằng giao diện tiếng Việt', 3, 'normal', 'todo', 16, -16],
  ['VN', 'Tìm kiếm không dấu phải ra kết quả có dấu', 5, 'high', 'review', 2, -11],
  ['VN', 'Nhờ hai khách hàng đọc thử', 0, 'low', 'todo', 25, -7],

  ['ES', 'Reunir las preguntas frecuentes de los últimos seis meses', 4, 'normal', 'done', -28, -38, -29],
  ['ES', 'Escribir el primer borrador', 4, 'normal', 'progress', 20, -30],
  ['ES', 'Confirmar los nombres definitivos de los planes con el equipo de ventas', 1, 'high', 'todo', 6, -22],
  ['ES', 'Grabar un vídeo corto de dos minutos', 0, 'low', 'todo', null, -22],

  ['DATA', 'List the numbers that people really read', 5, 'high', 'todo', 13, -4],
  ['DATA', 'Find out who owns each of the four files', 1, 'normal', 'todo', 15, -4],
  ['DATA', 'Agree on one definition of an active customer', 0, 'normal', 'todo', 20, -4],

  ['SEC', 'Export the list of accounts', 6, 'high', 'done', -70, -88, -72],
  ['SEC', 'Ask each lead to confirm the accounts of the team', 6, 'high', 'done', -55, -80, -50],
  ['SEC', 'Close accounts that nobody claimed', 2, 'urgent', 'done', -40, -60, -41],
  ['SEC', 'Write down how to do this next year', 6, 'normal', 'done', -21, -45, -22],
]

const DESCRIPTIONS: Record<string, string> = {
  'Redirect the old addresses to the new pages': 'The list of the 340 most visited old addresses is ready. A page that has no successor leads to its section, not to the start page.\n\nDone when a check of the whole list finds no missing page.',
  'Send saved visits when the network is back': 'Visits are sent in the order they were saved. A visit that is refused stays in the list with the reason, and the ones after it still go.',
  'Two people edit the same visit: decide what wins': 'Options: the last one wins, or the second person is asked. Ask three people who do visits every day.',
  'Order desks and chairs': 'Fourteen places. Delivery takes at least five working days.',
}

export function seed(): Workspace {
  const day = today()
  const members: Member[] = MEMBERS.map(([name, role], i) => ({ id: `m${i + 1}`, name, role }))
  const projects: Project[] = PROJECTS.map(([key, name, lead, status, start, due, description], i) => ({
    id: `p${i + 1}`, key, name, description, leadId: `m${lead}`, status, start: addDays(day, start), due: addDays(day, due),
    next: TASKS.filter((row) => row[0] === key).length + 1, revision: 1,
  }))
  const numbers = new Map<string, number>()
  const tasks: Task[] = TASKS.map(([key, title, person, priority, status, due, created, done = null], i) => {
    const number = (numbers.get(key) ?? 0) + 1
    numbers.set(key, number)
    return {
      id: `t${i + 1}`,
      projectId: projects.find((p) => p.key === key)!.id,
      number, title, priority, status,
      description: DESCRIPTIONS[title] ?? '',
      assigneeId: person ? `m${person}` : null,
      due: due === null ? null : addDays(day, due),
      created: addDays(day, created),
      completed: done === null ? null : addDays(day, done),
      revision: 1,
    }
  })

  const at = (days: number, hour: number, minute: number) => {
    const d = now()
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, hour, minute).toISOString()
  }
  const task = (title: string) => tasks.find((t) => t.title === title)!
  const said = (title: string, days: number, hour: number, minute: number, what: string): Omit<Activity, 'id'> => {
    const found = task(title)
    const ref = reference(projects.find((p) => p.id === found.projectId)!, found)
    return { at: at(days, hour, minute), taskId: found.id, text: `${what} ${ref} ${title}` }
  }
  const activity: Activity[] = [
    said('Write the page about prices', -1, 16, 40, 'Inés Valdecantos moved to In review:'),
    said('Two people edit the same visit: decide what wins', -1, 14, 5, 'Mara Quillon moved to In review:'),
    said('Tìm kiếm không dấu phải ra kết quả có dấu', -1, 11, 20, 'Dev Okonjo-Reyes moved to In review:'),
    said('Order desks and chairs', -2, 15, 30, 'Mara Quillon started:'),
    said('List the numbers that people really read', -4, 10, 15, 'Mara Quillon added:'),
    said('Measure the meeting rooms', -9, 17, 0, 'Dev Okonjo-Reyes finished:'),
  ].map((item, i) => ({ id: `a${i + 1}`, ...item }))
  return { members, projects, tasks, activity }
}
