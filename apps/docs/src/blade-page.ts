// Entry of the rendered Blade example pages (public/blade/<id>/<name>.html, written by
// packages/blade/bin/render-examples.php). It gives them the docs stylesheet and the same URL switches as the
// Vue examples: ?theme=light|dark&motion=calm|expressive&look=calm|expressive&dir=ltr|rtl. Alpine and the element plugin are plain
// scripts on the page, as on a site that loads Alpine as a static file.
import './style.css'

const params = new URLSearchParams(location.search)
const root = document.documentElement
root.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light'
root.dataset.motion = params.get('motion') === 'expressive' ? 'expressive' : 'calm'
if (params.get('look') === 'expressive') root.dataset.look = 'expressive'
root.dir = params.get('dir') === 'rtl' ? 'rtl' : 'ltr'
