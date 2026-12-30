// The page moves and removes the rows of a rendered form in the DOM. The names follow the place of a row, as a server reads them.
const list = () => document.querySelector('[data-rows]')!
const number = () => [...list().children].forEach((row, i) => row.querySelectorAll<HTMLInputElement>('[name^="rows["]').forEach((el) => (el.name = el.name.replace(/^rows\[\d+\]/, `rows[${i}]`))))
document.querySelector('[data-last-first]')!.addEventListener('click', () => (list().prepend(list().lastElementChild!), number()))
document.querySelector('[data-remove-first]')!.addEventListener('click', () => (list().firstElementChild!.remove(), number()))
export {}
