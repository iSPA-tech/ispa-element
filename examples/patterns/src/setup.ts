// `?dark` shows the page in the dark theme. The admin frame has its own `main`, so it gets a plain box as its host.
const query = new URLSearchParams(location.search)
if (query.has('dark')) document.documentElement.classList.add('dark')
if (query.get('pattern') === 'responsive-admin-page') {
  const host = document.createElement('div')
  host.id = 'app'
  document.getElementById('app')!.replaceWith(host)
}
