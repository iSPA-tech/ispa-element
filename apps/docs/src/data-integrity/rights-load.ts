// What a page without a framework does when a node opens: it adds the list and calls `refresh()`. For the html page and the Astro page.
import { CHILDREN } from './rights.ts'

document.addEventListener('ispa:load', (event) => {
  const tag = event.target as HTMLElement & { refresh: () => void }
  const name = tag.dataset.name
  const list = document.createElement('ul')
  list.innerHTML = CHILDREN.map(({ key, title }) => `<li><label><input type="checkbox" name="${name}" value="${key}"> ${title}</label></li>`).join('')
  ;(event as CustomEvent<{ item: HTMLElement }>).detail.item.append(list)
  tag.refresh()
})
