import './styles.ts'
import '@ispa-tech/element-css/tree.css'
import '@ispa-tech/element-css/tree-node.css'
import './rights-load.ts'

const box = (name: string, key: string, title: string) => `<label><input type="checkbox" name="${name}" value="${key}"> ${title}</label>`
const saved = (name: string, key: string) => `<input type="hidden" data-part="unloaded" name="${name}" value="${key}">`
const tree = (name: string, label: string, placed: boolean) => `
  <ispa-tree class="ispa-tree" aria-label="${label}" data-name="${name}">
    ${placed ? '' : saved(name, 'write')}${saved(name, 'old')}
    <ul><li data-lazy>${box(name, 'books', 'Books')}${placed ? saved(name, 'write') : ''}</li><li>${box(name, 'pages', 'Pages')}</li></ul>
  </ispa-tree>`

export default function mount(target: HTMLElement, sent: string): void {
  target.innerHTML = `
    <form action="${sent}" method="post" target="sink" aria-label="Role">
      <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
      ${tree('rights', 'Rights', true)}${tree('unknown', 'Unknown', false)}
    </form>`
}
