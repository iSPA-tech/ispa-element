// dist/demo.html: every sample of demo/*.html with its markup, in one file that opens from the disk. The page itself has a few layout rules
// of its own and no Tailwind, because it shows that the stylesheet needs none.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const here = path.resolve(import.meta.dirname, '..')
const read = (file: string) => readFileSync(path.join(here, file), 'utf8')

/** Title, then the samples: file, name, a sentence, and `wide` for one that fills the line. */
type Sample = [file: string, name: string, text: string, wide?: true]
const groups: Array<[title: string, samples: Sample[]]> = [
  ['Actions', [
    ['button', 'Button', 'One class for the look and one for the size, on a <code>&lt;button&gt;</code> or a link.'],
    ['button-sizes', 'Button sizes', '24, 28, 32, 36 and 40 pixels, level with the fields. Only the text of the smallest two is smaller.'],
    ['button-states', 'Disabled and busy', 'The attribute is enough, there is no class for it.'],
    ['toggle-button', 'Toggle button', 'It turns <code>aria-pressed</code> on and off. The page hears <code>ispa:toggle</code>.'],
    ['copy-button', 'Copy button', 'Copies a value, or the text of another element, and says so.'],
    ['popconfirm', 'Ask before a button', 'OK lets the press through, so the button does what it always does. The page can wait for a request first.'],
    ['action-bar', 'Action bar', 'Stands at the bottom of the window while something is picked.'],
  ]],
  ['Fields', [
    ['input', 'Text field', 'The buttons to clear the field and to show the password work by themselves, and so does the count.', true],
    ['input-states', 'Error and disabled field', '<code>aria-invalid</code> and <code>disabled</code> bring the look.', true],
    ['textarea', 'Text area', 'The first one grows with its text.', true],
    ['select', 'Select', 'The list of the browser. No script.'],
    ['select-drawn', 'Select with a search', 'A native <code>&lt;select&gt;</code> in <code>&lt;ispa-select&gt;</code>: with a search, a clear button, or several values. The form sends the native one.'],
    ['checkbox', 'Checkbox', '', true],
    ['radio', 'Radio', ''],
    ['radio-card', 'Radio cards', '', true],
    ['switch', 'Switch', '', true],
    ['segmented', 'Segmented control', 'Radios in one strip.'],
    ['chip-group', 'Chips', 'Checkboxes or radios.'],
    ['input-number', 'Number', 'The buttons follow <code>min</code>, <code>max</code> and <code>step</code>.'],
    ['slider', 'Slider', 'Around a native range input.', true],
    ['rate', 'Stars', 'Radios for a score, or a picture of one.'],
    ['date-picker', 'Date', 'Around a native date input, which holds the value. Without the script the calendar of the browser opens.'],
    ['range-picker', 'Two dates', 'With presets from a <code>&lt;datalist&gt;</code>.'],
    ['time-picker', 'Time', ''],
    ['form', 'Form', 'What the browser checks is said under the field, in the words of the page.', true],
    ['editable-text', 'Text that can be edited', 'Enter saves, Escape goes back. The page can refuse a text.'],
  ]],
  ['Overlays', [
    ['modal', 'Modal', 'A <code>&lt;dialog&gt;</code> that a button opens by its <code>id</code>. Escape and the dark area cancel; the page can refuse in the <code>cancel</code> event.'],
    ['modal-pinned', 'Modal that asks for an answer', 'With <code>closedby="none"</code> only a button closes it.'],
    ['drawer', 'Drawer', 'The same dialog at an edge: <code>right</code>, <code>left</code>, <code>top</code> or <code>bottom</code>.'],
    ['popover', 'Popover', 'Opens on a press, or on hover and focus, beside its button.'],
    ['tooltip', 'Tooltip', 'On hover and on keyboard focus, also for a disabled button.'],
    ['lightbox', 'Pictures', 'Links to the large pictures. The script opens them over the page.', true],
  ]],
  ['Messages', [
    ['alert', 'Alert', 'The close button takes it away. The page hears <code>ispa:dismiss</code> and can prevent it.', true],
    ['badge', 'Badge', ''],
    ['tag', 'Tag', ''],
    ['badge-count', 'Count on a button', ''],
    ['attention-strip', 'Things that need attention', '', true],
    ['result', 'Result', '', true],
    ['empty', 'Nothing here yet', '', true],
    ['spin', 'Spinner', ''],
    ['skeleton', 'Skeleton', '', true],
  ]],
  ['Data', [
    ['table', 'Table', 'Sorts and picks the rows that are on the page.', true],
    ['pagination', 'Pagination', 'Links to pages. No script.'],
    ['tree', 'Tree', 'Made of a nested list, with the arrow keys.', true],
    ['tree-check', 'Tree with boxes', 'A press on a parent goes to its children. The form sends the native boxes.', true],
    ['stat-tile', 'Figure with a trend', ''],
    ['statistic', 'Figure', ''],
    ['count', 'Number that counts', 'It moves when the page changes <code>value</code>.'],
    ['countdown', 'Countdown', ''],
    ['progress', 'Progress', '', true],
    ['usage-meter', 'Usage', '', true],
    ['rating-summary', 'Ratings', '', true],
    ['steps', 'Steps', '', true],
    ['timeline', 'Timeline', '', true],
    ['descriptions', 'Details', '', true],
    ['avatar', 'Avatar', ''],
    ['avatar-group', 'Avatar group', ''],
    ['qr-code', 'QR code', 'What stands in the tag shows while there is no script.'],
  ]],
  ['Page', [
    ['tabs', 'Tabs', '', true],
    ['card', 'Card', '', true],
    ['collapse', 'Collapse', 'Made of <code>&lt;details&gt;</code>: no script at all.', true],
    ['read-more', 'Read more', 'The button is there only when the text is longer than its lines.', true],
    ['breadcrumb', 'Breadcrumb', ''],
    ['divider', 'Divider', '', true],
  ]],
]

const listed = groups.flatMap(([, samples]) => samples.map(([file]) => file))
const missing = readdirSync(path.join(here, 'demo')).map((file) => file.replace(/\.html$/, '')).filter((file) => !listed.includes(file))
if (missing.length) throw new Error(`not on the demo page: ${missing.join(', ')}`)

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const sample = ([file, name, text, wide]: Sample) => {
  const markup = read(`demo/${file}.html`).trim()
  return `<section class="sample" id="sample-${file}">
<h3>${name}</h3>${text && `\n<p>${text}</p>`}
<div class="view${wide ? ' wide' : ''}">
${markup}
</div>
<details><summary>Markup</summary><div class="code"><ispa-copy-button target="#code-${file}" size="xs"></ispa-copy-button><pre tabindex="0" aria-label="Markup of ${name}"><code id="code-${file}">${escape(markup)}</code></pre></div></details>
</section>`
}
const slug = (title: string) => title.toLowerCase().replaceAll(' ', '-')
const use = `<link rel="stylesheet" href="element.css">
<script src="element.iife.js" defer></script>`

const page = `<!DOCTYPE html>
<html lang="en" data-theme="light" data-motion="calm">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>iSPA Element for plain HTML</title>
<style>${read('dist/element.css')}</style>
<style>
*, *::before, *::after { box-sizing: border-box; }
html { scroll-padding-top: 16px; }
body { margin: 0; background: var(--color-bg); color: var(--color-ink); font: 16px/1.5 system-ui, sans-serif; }
a { color: var(--color-primary-ink); }
code, pre { font: 13px/1.6 ui-monospace, Menlo, Consolas, monospace; }
p { margin: 0; max-width: 68ch; color: var(--color-ink-muted); }
small { display: block; margin-top: 4px; color: var(--color-danger-ink); }
label:not([class]) { display: block; margin-bottom: 4px; font-size: 14px; }
h1 { margin: 0; font-size: 28px; line-height: 1.2; }
h2 { margin: 48px 0 0; font-size: 20px; }
h3 { margin: 0; font-size: 16px; }
.page { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 48px; max-width: 1120px; margin: 0 auto; padding: 40px 24px 96px; }
.menu { position: sticky; top: 24px; align-self: start; max-height: calc(100vh - 48px); overflow: auto; font-size: 14px; }
.menu strong { display: block; margin: 16px 0 4px; font-weight: 600; }
.menu a { display: block; padding: 3px 0; color: var(--color-ink-muted); text-decoration: none; }
.menu a:hover { color: var(--color-primary-ink); }
.top { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
.switches { display: flex; flex-wrap: wrap; gap: 8px; }
.sample { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; margin-top: 32px; }
.view { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 24px; border: 1px solid var(--color-border); border-radius: 12px; background: var(--color-surface); }
.view:has(> .ispa-badge-count) { gap: 28px; }
.wide { display: block; }
.wide > * + label { margin-top: 16px; }
.wide > .ispa-textarea + .ispa-textarea, .wide > .ispa-checkbox + *, .wide > .ispa-tabs + .ispa-tabs, .wide > .ispa-alert + .ispa-alert, .wide > .ispa-progress + .ispa-progress { margin-top: 12px; }
summary { cursor: pointer; }
.sample > details > summary { width: fit-content; font-size: 14px; color: var(--color-ink-muted); }
.code { position: relative; margin-top: 8px; }
.code > ispa-copy-button { position: absolute; top: 8px; right: 8px; }
pre { margin: 0; padding: 16px; overflow: auto; border-radius: 12px; background: var(--color-surface-sunken); }
@media (max-width: 800px) {
  .page { grid-template-columns: minmax(0, 1fr); padding: 24px 16px 64px; }
  .menu { display: none; }
  .view { padding: 16px; }
}
</style>
</head>
<body>
<div class="page">
<nav class="menu" aria-label="Components">
${groups.map(([title, samples]) => `<strong>${title}</strong>\n${samples.map(([file, name]) => `<a href="#sample-${file}">${name}</a>`).join('\n')}`).join('\n')}
</nav>
<main>
<header class="top">
<h1>iSPA Element for plain HTML</h1>
<p>One stylesheet and one script. No framework, no build step, no Tailwind. Copy the markup of a sample into your page, and add these two lines to its head:</p>
<div class="code"><ispa-copy-button target="#code-use" size="xs"></ispa-copy-button><pre tabindex="0" aria-label="How to load it"><code id="code-use">${escape(use)}</code></pre></div>
<div class="switches">
<button type="button" class="ispa-button ispa-button--default ispa-button--base" data-switch="theme" data-values="light dark" aria-pressed="false">Dark</button>
<button type="button" class="ispa-button ispa-button--default ispa-button--base" data-switch="motion" data-values="calm expressive" aria-pressed="false">Expressive motion</button>
</div>
</header>
${groups.map(([title, samples]) => `<h2 id="${slug(title)}">${title}</h2>\n${samples.map(sample).join('\n')}`).join('\n')}
</main>
</div>
<script>${read('dist/element.iife.js').replaceAll('</script', '<\\/script')}</script>
<script>
for (const button of document.querySelectorAll('[data-switch]'))
  button.addEventListener('click', () => {
    const { switch: name, values } = button.dataset
    const [off, on] = values.split(' ')
    const now = document.documentElement.dataset[name] === off
    document.documentElement.dataset[name] = now ? on : off
    if (name === 'motion') document.documentElement.toggleAttribute('data-look', now), now && (document.documentElement.dataset.look = on)
    button.setAttribute('aria-pressed', now)
    button.classList.toggle('ispa-button--primary', now)
    button.classList.toggle('ispa-button--default', !now)
  })
for (const link of document.querySelectorAll('.view a[href="#"]')) link.addEventListener('click', (event) => event.preventDefault())
</script>
</body>
</html>
`
const ids = [...page.replace(/<(script|style|code)\b[\s\S]*?<\/\1>/g, '').matchAll(/ id="([^"]+)"/g)].map(([, id]) => id!)
const twice = ids.filter((id, i) => ids.indexOf(id) !== i)
if (twice.length) throw new Error(`two elements of the demo page have the id ${twice.join(', ')}`)
writeFileSync(path.join(here, 'dist/demo.html'), page)
