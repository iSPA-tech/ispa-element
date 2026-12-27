import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'

// Windows forced colours (high contrast) removes box shadows and replaces background colours, so a state that is drawn with one of them
// disappears. Each check compares the pixels of two states of one control, inside the control and away from any text.

/** The pages that show every state on one screen. The plain HTML one is built here from the compiled CSS. */
const PAGE = 'forced-colors/states'
const ADAPTERS = ['vue', 'react', 'blade', 'html'] as const
type Adapter = (typeof ADAPTERS)[number]

const urlOf = (adapter: Exclude<Adapter, 'html'>, scheme: string) => {
  const query = `theme=${scheme}&motion=calm&dir=ltr`
  if (adapter === 'blade') return `/blade/${PAGE}.html?${query}`
  return `/${adapter === 'react' ? 'react.html' : ''}?example=${PAGE}&${query}`
}

const state = (control: string, name: string, inside: string) => `[data-control="${control}"] [data-state="${name}"] ${inside}`

// Plain HTML: the states come from the native control, so the markup carries no state class.
const row = (control: string, items: Record<string, string>) =>
  `<section data-control="${control}" style="display:flex;flex-wrap:wrap;gap:24px;padding:16px">${Object.entries(items)
    .map(([name, html]) => `<div data-state="${name}">${html}</div>`)
    .join('')}</section>`
const flags = (on: boolean, off: boolean) => `${on ? ' checked' : ''}${off ? ' disabled' : ''}`
const box = (kind: 'checkbox' | 'radio', name: string, on: boolean, off: boolean, extra = '') =>
  kind === 'checkbox'
    ? `<label class="ispa-checkbox"><span class="ispa-checkbox__box"><input class="ispa-checkbox__input" type="checkbox"${flags(on, off)}${extra}></span><span class="ispa-checkbox__label">Label</span></label>`
    : `<label class="ispa-radio"><input class="ispa-radio__input" type="radio" name="${name}"${flags(on, off)}><span class="ispa-radio__label">Label</span></label>`
const choices = (kind: 'checkbox' | 'radio') =>
  row(kind, {
    off: box(kind, 'a', false, false),
    on: box(kind, 'b', true, false),
    'disabled-off': box(kind, 'c', false, true),
    'disabled-on': box(kind, 'd', true, true),
    focus: box(kind, 'e', false, false),
  })
const toggle = (on: boolean, off: boolean) =>
  `<div class="ispa-switch ispa-switch--alone"><span class="ispa-switch__control ispa-switch__control--medium"><span class="ispa-switch__track ispa-switch__track--medium ispa-switch__track--default"></span><span class="ispa-switch__knob ispa-switch__knob--medium"></span><input class="ispa-switch__input" type="checkbox" role="switch" aria-label="s"${flags(on, off)}></span></div>`
const range = (at: number, off: boolean) =>
  `<div style="width:192px;padding:8px 0"><div class="ispa-slider ispa-slider--enabled" style="--slider-pos:${at}%"><span class="ispa-slider__rail"></span><span class="ispa-slider__track ispa-slider__track--enabled"></span><span class="ispa-slider__handle ispa-slider__handle--enabled"></span><input class="ispa-slider__input" type="range" value="${at}" aria-label="s"${off ? ' disabled' : ''}></div></div>`
const bar = (percent: number) =>
  `<div class="ispa-progress" style="width:224px" role="progressbar" aria-label="p" aria-valuenow="${percent}"><div class="ispa-progress__track ispa-progress__track--default"><div class="ispa-progress__bar ispa-progress__bar--primary" style="--gap:${100 - percent}%"></div></div></div>`
const tabList = (type: 'line' | 'card') =>
  `<div class="ispa-tabs"><div class="ispa-tabs__list ispa-tabs__list--${type}" role="tablist">${['Chosen', 'Other', 'Off']
    .map(
      (label, i) =>
        `<button type="button" role="tab" class="ispa-tabs__tab ispa-tabs__tab--${type}${type === 'line' ? ' ispa-tabs__tab--base' : ''}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"${i === 2 ? ' aria-disabled="true"' : ''}>${label}</button>`,
    )
    .join('')}</div></div>`
// One name for each group: radios of one name in two groups would leave only the last one checked.
const segments = (group: string) => `<div class="ispa-segmented ispa-segmented--base" role="radiogroup" aria-label="s">${['Chosen', 'Other', 'Off']
  .map(
    (label, i) =>
      `<label class="ispa-segmented__option ispa-segmented__option--base"><input type="radio" class="ispa-segmented__input" name="${group}"${flags(i === 0, i === 2)}>${label}</label>`,
  )
  .join('')}</div>`

const htmlPage = () =>
  `<!doctype html><style>${readFileSync(path.resolve(import.meta.dirname, '../../css/dist/all.css'), 'utf8')}</style><body>${[
    choices('checkbox'),
    choices('radio'),
    row('switch', { off: toggle(false, false), on: toggle(true, false), 'disabled-off': toggle(false, true), 'disabled-on': toggle(true, true), focus: toggle(false, false) }),
    row('slider', { 'value-20': range(20, false), 'value-80': range(80, false), 'value-50': range(50, false), disabled: range(50, true), focus: range(40, false) }),
    row('progress', { 'value-10': bar(10), 'value-70': bar(70) }),
    row('tabs', { line: tabList('line'), card: tabList('card'), 'line-focus': tabList('line') }),
    row('segmented', { default: segments('one'), focus: segments('two') }),
  ].join('')}</body>`

/** A part of an element to compare, from its size: the parts below hold no text. */
type Region = (width: number, height: number) => { x: number; y: number; width: number; height: number }
const whole: Region = (width, height) => ({ x: 0, y: 0, width, height })
/** A strip of the left padding, clear of the border. */
const inset: Region = (_w, height) => ({ x: 3, y: Math.floor(height / 2) - 5, width: 4, height: 10 })
/** The bottom edge, where the line of a chosen tab is. */
const underline: Region = (width, height) => ({ x: Math.floor(width / 2) - 10, y: height - 4, width: 20, height: 4 })

async function shot(page: Page, target: Locator, region: Region): Promise<Buffer> {
  await target.scrollIntoViewIfNeeded()
  const at = (await target.boundingBox())!
  const part = region(Math.floor(at.width), Math.floor(at.height))
  return page.screenshot({ animations: 'disabled', clip: { x: Math.round(at.x) + part.x, y: Math.round(at.y) + part.y, width: part.width, height: part.height } })
}

// The bar for a different pixel is low: in the light emulation `GrayText` differs from `CanvasText` in one channel, by 96.
/** How many pixels of two pictures are different. */
const differing = (page: Page, a: Buffer, b: Buffer) =>
  page.evaluate(
    async (urls) => {
      const [one, two] = await Promise.all(
        urls.map(async (url) => {
          const image = new Image()
          image.src = url
          await image.decode()
          return image
        }),
      )
      const width = Math.min(one!.width, two!.width)
      const height = Math.min(one!.height, two!.height)
      const read = (image: HTMLImageElement) => {
        const context = new OffscreenCanvas(width, height).getContext('2d')!
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, width, height).data
      }
      const [first, second] = [read(one!), read(two!)]
      let count = 0
      for (let i = 0; i < first.length; i += 4)
        if (Math.abs(first[i]! - second[i]!) + Math.abs(first[i + 1]! - second[i + 1]!) + Math.abs(first[i + 2]! - second[i + 2]!) > 48) count++
      return count
    },
    [a, b].map((buffer) => `data:image/png;base64,${buffer.toString('base64')}`),
  )

interface Pair {
  control: string
  name: string
  a: [state: string, inside: string]
  b: [state: string, inside: string]
  region?: Region
  /** Adapters that do not have this look. */
  not?: Adapter[]
}

const pair = (control: string, name: string, a: Pair['a'], b: Pair['b'], more: Partial<Pair> = {}): Pair => ({ control, name, a, b, ...more })
const same = (control: string, a: string, b: string, inside: string, more: Partial<Pair> = {}) => pair(control, `${a} / ${b}`, [a, inside], [b, inside], more)
const nth = (selector: string, n: number) => `${selector} >> nth=${n}`

const CHECKBOX = 'input'
const SWITCH = '[role=switch]'
const SLIDER = '> div'
const TRACK = '[role=progressbar] > :first-child'
const TAB = '[role=tab]'
const SEGMENT = ':is(button[role=radio], label.ispa-segmented__option)'
const BUTTON = 'label'
// The Vue and Blade looks that plain CSS does not have.
const VIEWS_ONLY: Adapter[] = ['react', 'html']

const PAIRS: Pair[] = [
  same('checkbox', 'off', 'on', CHECKBOX),
  same('checkbox', 'off', 'mixed', CHECKBOX, { not: ['html'] }),
  same('checkbox', 'off', 'disabled-off', CHECKBOX),
  same('checkbox', 'on', 'disabled-on', CHECKBOX),
  same('checkbox', 'disabled-off', 'disabled-on', CHECKBOX),
  same('checkbox', 'chip-off', 'chip-on', 'label', { not: VIEWS_ONLY }),
  same('radio', 'off', 'on', 'input'),
  same('radio', 'off', 'disabled-off', 'input'),
  same('radio', 'on', 'disabled-on', 'input'),
  same('radio', 'disabled-off', 'disabled-on', 'input'),
  same('radio', 'card-off', 'card-on', 'input', { not: ['html'] }),
  pair('radio', 'button chosen / other (outline)', ['buttons-outline', nth(BUTTON, 0)], ['buttons-outline', nth(BUTTON, 1)], { region: inset, not: VIEWS_ONLY }),
  pair('radio', 'button chosen / other (solid)', ['buttons-solid', nth(BUTTON, 0)], ['buttons-solid', nth(BUTTON, 1)], { region: inset, not: VIEWS_ONLY }),
  pair('radio', 'button chosen / chosen disabled', ['buttons-outline', nth(BUTTON, 0)], ['buttons-disabled', nth(BUTTON, 0)], { region: inset, not: VIEWS_ONLY }),
  same('switch', 'off', 'on', SWITCH),
  same('switch', 'off', 'disabled-off', SWITCH),
  same('switch', 'on', 'disabled-on', SWITCH),
  same('switch', 'small-off', 'small-on', SWITCH, { not: ['html'] }),
  same('switch', 'icon-off', 'icon-on', SWITCH, { not: ['html'] }),
  same('switch', 'loading-off', 'loading', SWITCH, { not: ['html'] }),
  same('slider', 'value-20', 'value-80', SLIDER),
  same('slider', 'value-50', 'disabled', SLIDER),
  same('progress', 'value-10', 'value-70', TRACK),
  pair('tabs', 'line chosen / other', ['line', nth(TAB, 0)], ['line', nth(TAB, 1)], { region: underline }),
  pair('tabs', 'card chosen / other', ['card', nth(TAB, 0)], ['card', nth(TAB, 1)], { region: inset }),
  pair('segmented', 'chosen / other', ['default', nth(SEGMENT, 0)], ['default', nth(SEGMENT, 1)], { region: inset }),
]

/** The focus lands on `focus`; what is drawn around `[data-state]` must change and something there must have an outline. */
const FOCUS: { control: string; state: string; focus: string; not?: Adapter[] }[] = [
  { control: 'checkbox', state: 'focus', focus: 'input' },
  { control: 'radio', state: 'focus', focus: 'input' },
  { control: 'radio', state: 'card-focus', focus: 'input', not: ['html'] },
  { control: 'radio', state: 'buttons-focus', focus: 'input:checked', not: VIEWS_ONLY },
  { control: 'switch', state: 'focus', focus: SWITCH },
  { control: 'slider', state: 'focus', focus: '[role=slider], input[type=range]' },
  { control: 'tabs', state: 'line-focus', focus: '[role=tab][tabindex="0"]' },
  { control: 'segmented', state: 'focus', focus: 'button[aria-checked="true"], input:checked' },
]

for (const adapter of ADAPTERS)
  // The compiled plain CSS has its dark values behind a switch of the page, which the markup here does not set: plain HTML is
  // checked in the light scheme only.
  for (const scheme of adapter === 'html' ? (['light'] as const) : (['light', 'dark'] as const))
    test.describe(`${adapter} ${scheme}`, () => {

      test.beforeEach(async ({ page }) => {
        await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme, reducedMotion: 'reduce' })
        if (adapter === 'html') await page.setContent(htmlPage())
        else await page.goto(urlOf(adapter, scheme), { waitUntil: 'networkidle' })
        await page.locator('[data-control] [data-state]').first().waitFor()
        await page.evaluate(() => document.fonts.ready)
        await page.mouse.move(0, 0)
      })

      test('states differ', async ({ page }) => {
        const lost: string[] = []
        for (const { control, name, a, b, region = whole, not } of PAIRS) {
          if (not?.includes(adapter)) continue
          const count = await differing(
            page,
            await shot(page, page.locator(state(control, ...a)), region),
            await shot(page, page.locator(state(control, ...b)), region),
          )
          console.log(`DIFF\t${adapter}\t${scheme}\t${control}\t${name}\t${count}`)
          if (count < 12) lost.push(`${control}: ${name} (${count} pixels differ)`)
        }
        expect(lost).toEqual([])
      })

      test('disabled text is grey', async ({ page }) => {
        const colour = (target: Locator) => target.evaluate((el) => getComputedStyle(el).color)
        const tabs = page.locator(state('tabs', 'line', TAB))
        expect(await colour(tabs.nth(2))).not.toBe(await colour(tabs.nth(1)))
        const segments = page.locator(state('segmented', 'default', SEGMENT))
        const look = (target: Locator) => target.evaluate((el) => `${getComputedStyle(el).color} ${getComputedStyle(el).opacity}`)
        expect(await look(segments.nth(2))).not.toBe(await look(segments.nth(1)))
      })

      test('focus shows', async ({ page }) => {
        const hidden: string[] = []
        for (const { control, state: name, focus, not } of FOCUS) {
          if (not?.includes(adapter)) continue
          const holder = page.locator(`[data-control="${control}"] [data-state="${name}"]`)
          await holder.scrollIntoViewIfNeeded()
          const at = (await holder.boundingBox())!
          const clip = { x: at.x - 6, y: at.y - 6, width: at.width + 12, height: at.height + 12 }
          const before = await page.screenshot({ animations: 'disabled', clip })
          await holder
            .locator(focus)
            .first()
            .evaluate((el) => (el as HTMLElement).focus({ focusVisible: true, preventScroll: true } as FocusOptions))
          const after = await page.screenshot({ animations: 'disabled', clip })
          const outlined = await holder.evaluate((el) =>
            [...el.querySelectorAll('*')].some((node) => {
              const style = getComputedStyle(node)
              return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 1
            }),
          )
          const count = await differing(page, before, after)
          console.log(`FOCUS\t${adapter}\t${scheme}\t${control}\t${name}\t${count}\t${outlined}`)
          if (!outlined || count < 12) hidden.push(`${control}: ${name} (outline ${outlined}, ${count} pixels differ)`)
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
        }
        expect(hidden).toEqual([])
      })
    })

// Buttons, text fields, selects and the dialog. Forced colours removes `inset-ring` and `shadow`, which is all the edge these have, and
// puts its own colour over a `transparent` one. The pages are `forced-colors/fields`.
const FIELDS_PAGE = 'forced-colors/fields'

const button = (look: string, label: string, attrs = '') =>
  `<button type="button" class="ispa-button ispa-button--${look} ispa-button--base" style="margin:0"${attrs}>${label}</button>`
const busy = (look: string) =>
  button(look, '<span class="ispa-button__spinner ispa-button__spinner--base" data-part="spinner" aria-hidden="true"></span>Button', ' aria-busy="true" aria-disabled="true"')
const fieldAttrs = (error: boolean, off: boolean) => `${error ? ' aria-invalid="true"' : ''}${off ? ' disabled' : ''}`
const HTML_FIELDS: Record<string, (error: boolean, off: boolean) => string> = {
  input: (error, off) =>
    `<span class="ispa-input ispa-input--base ispa-input--default" style="width:160px"><span class="ispa-input__field ispa-input__field--base ispa-input__field--default" data-part="field"><input class="ispa-input__input" value="Text" aria-label="i"${fieldAttrs(error, off)}></span></span>`,
  textarea: (error, off) =>
    `<span class="ispa-textarea ispa-textarea--default ispa-textarea--drag" style="width:160px"><span class="ispa-textarea__field ispa-textarea__field--default" data-part="field"><textarea class="ispa-textarea__input ispa-textarea__input--drag" rows="2" aria-label="t"${fieldAttrs(error, off)}>Text</textarea></span></span>`,
  select: (error, off) =>
    `<span class="ispa-select ispa-select--base ispa-select--default" style="width:160px"><span class="ispa-select__field ispa-select__field--base ispa-select__field--default" data-part="field"><select class="ispa-select__native ispa-select__native--base" aria-label="s"${fieldAttrs(error, off)}><option>One</option></select></span></span>`,
}
const htmlFieldsPage = () =>
  `<!doctype html><style>${readFileSync(path.resolve(import.meta.dirname, '../../css/dist/all.css'), 'utf8')}</style><body>${[
    row('button', {
      default: button('default', 'Button'),
      primary: button('primary', 'Button'),
      danger: button('default-danger', 'Button'),
      'primary-danger': button('primary-danger', 'Button'),
      ghost: button('ghost', 'Button'),
      text: button('text', 'Button'),
      link: button('link', 'Button'),
      dashed: button('dashed', 'Button'),
      tone: button('success', 'Button'),
      disabled: button('default', 'Button', ' disabled'),
      'disabled-primary': button('primary', 'Button', ' disabled'),
      'disabled-ghost': button('ghost', 'Button', ' disabled'),
      'disabled-link': button('link', 'Button', ' disabled'),
      loading: busy('default'),
      'loading-primary': busy('primary'),
      focus: button('default', 'Button'),
      'focus-primary': button('primary', 'Button'),
    }),
    ...Object.entries(HTML_FIELDS).map(([control, field]) =>
      row(control, {
        default: field(false, false),
        error: field(true, false),
        disabled: field(false, true),
        focus: field(false, false),
        'focus-error': field(true, false),
      }),
    ),
    row('dialog', {
      modal: '<button type="button" data-open-dialog onclick="document.querySelector(\'dialog\').showModal()">Open</button><dialog class="ispa-modal ispa-modal--top"><div class="ispa-modal__wrap"><div class="ispa-modal__layout ispa-modal__layout--top"><div class="ispa-modal__panel ispa-modal__panel--top" data-part="panel" style="width:300px"><div class="ispa-modal__body">Body</div></div></div></div></dialog>',
    }),
  ].join('')}</body>`

const BUTTONS = ['default', 'primary', 'danger', 'primary-danger', 'ghost', 'text', 'link', 'dashed', 'tone', 'disabled', 'disabled-primary', 'disabled-ghost', 'disabled-link', 'loading', 'loading-primary']
const FIELD_CONTROLS = ['input', 'textarea', 'select']
const FIELD_STATES = ['default', 'error', 'disabled']
/** The box that is drawn: the button itself, or the box around a native or a text control. */
const boxOf = (page: Page, control: string, name: string) =>
  page.locator(state(control, name, control === 'button' ? 'button' : ':is([data-part=field], [data-part=selector])')).first()

/** The computed value of a system colour under this emulation. */
const systemColour = (page: Page, name: string) =>
  page.evaluate((name) => {
    const probe = document.body.appendChild(document.createElement('span'))
    probe.style.color = name
    const value = getComputedStyle(probe).color
    probe.remove()
    return value
  }, name)

/** For each side of a box, how many of 20 pixels along its middle are unlike the inside of the box beside them. */
async function sides(page: Page, target: Locator): Promise<number[]> {
  await target.scrollIntoViewIfNeeded()
  const at = (await target.boundingBox())!
  // Every pixel the box touches: with a width that is not a whole number, the last edge lies in a pixel that is only partly the box's.
  const [x, y] = [Math.floor(at.x), Math.floor(at.y)]
  const clip = { x, y, width: Math.ceil(at.x + at.width) - x, height: Math.ceil(at.y + at.height) - y }
  const png = await page.screenshot({ animations: 'disabled', clip })
  return page.evaluate(
    async (url) => {
      const image = new Image()
      image.src = url
      await image.decode()
      const { width, height } = image
      const context = new OffscreenCanvas(width, height).getContext('2d')!
      context.drawImage(image, 0, 0)
      const data = context.getImageData(0, 0, width, height).data
      const unlike = (ax: number, ay: number, bx: number, by: number) => {
        const [a, b] = [(ay * width + ax) * 4, (by * width + bx) * 4]
        return Math.abs(data[a]! - data[b]!) + Math.abs(data[a + 1]! - data[b + 1]!) + Math.abs(data[a + 2]! - data[b + 2]!) > 48
      }
      const along = (length: number, edge: (i: number) => boolean) => {
        let count = 0
        const from = Math.max(0, Math.floor(length / 2) - 10)
        for (let i = from; i < from + 20 && i < length; i++) if (edge(i)) count++
        return count
      }
      // The rounded position of a box can be one pixel off, so the two outer pixels count.
      return [
        along(width, (x) => unlike(x, 0, x, 4) || unlike(x, 1, x, 4)),
        along(height, (y) => unlike(width - 1, y, width - 5, y) || unlike(width - 2, y, width - 5, y)),
        along(width, (x) => unlike(x, height - 1, x, height - 5) || unlike(x, height - 2, x, height - 5)),
        along(height, (y) => unlike(0, y, 4, y) || unlike(1, y, 4, y)),
      ]
    },
    `data:image/png;base64,${png.toString('base64')}`,
  )
}

const dialogPanel = async (page: Page) => {
  await page.locator('[data-open-dialog]').click()
  const panel = page.locator('dialog[open] :is([data-part=panel], .ispa-modal__panel)').first()
  await panel.waitFor()
  // Past the fade of the dialog.
  await page.waitForTimeout(500)
  await page.mouse.move(0, 0)
  return panel
}

for (const adapter of ADAPTERS)
  for (const scheme of adapter === 'html' ? (['light'] as const) : (['light', 'dark'] as const))
    test.describe(`${adapter} ${scheme} fields`, () => {
      test.beforeEach(async ({ page }) => {
        await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme, reducedMotion: 'reduce' })
        if (adapter === 'html') await page.setContent(htmlFieldsPage())
        else await page.goto(urlOf(adapter, scheme).replace(PAGE, FIELDS_PAGE), { waitUntil: 'networkidle' })
        await page.locator('[data-control] [data-state]').first().waitFor()
        await page.evaluate(() => document.fonts.ready)
        await page.mouse.move(0, 0)
      })

      test('boxes have an edge', async ({ page }) => {
        const lost: string[] = []
        const check = async (name: string, target: Locator, least = 12) => {
          const found = await sides(page, target)
          if (found.some((count) => count < least)) lost.push(`${name} (top, right, bottom, left: ${found.join(', ')})`)
        }
        // A link button is text, as a link is: it has no box to draw.
        for (const name of BUTTONS.filter((name) => !name.endsWith('link')))
          await check(`button ${name}`, boxOf(page, 'button', name), name === 'dashed' ? 6 : 12)
        for (const control of FIELD_CONTROLS) for (const name of FIELD_STATES) await check(`${control} ${name}`, boxOf(page, control, name))
        await check('dialog panel', await dialogPanel(page))
        expect(lost).toEqual([])
      })

      test('a link button has the colour of a link', async ({ page }) => {
        const colour = await boxOf(page, 'button', 'link').evaluate((el) => getComputedStyle(el).color)
        expect(colour).toBe(await systemColour(page, 'LinkText'))
      })

      test('disabled is GrayText', async ({ page }) => {
        const grey = await systemColour(page, 'GrayText')
        const look = (target: Locator, inner?: string) =>
          target.evaluate((el, inner) => {
            const style = getComputedStyle(el)
            const text = getComputedStyle((inner && el.querySelector(inner)) || el).color
            return { text, edge: style.borderTopColor, opacity: style.opacity }
          }, inner)
        const wrong: string[] = []
        for (const name of ['disabled', 'disabled-primary', 'disabled-ghost', 'disabled-link']) {
          const found = await look(boxOf(page, 'button', name))
          if (found.text !== grey || (name !== 'disabled-link' && found.edge !== grey) || found.opacity !== '1') wrong.push(`button ${name} ${JSON.stringify(found)}`)
        }
        for (const control of FIELD_CONTROLS) {
          const off = await look(boxOf(page, control, 'disabled'), 'input, textarea, select')
          if (off.text !== grey || off.edge !== grey) wrong.push(`${control} disabled ${JSON.stringify(off)}`)
          const on = await look(boxOf(page, control, 'default'), 'input, textarea, select')
          if (on.text === grey || on.edge === grey) wrong.push(`${control} default is grey too ${JSON.stringify(on)}`)
        }
        expect((await look(boxOf(page, 'button', 'default'))).text).not.toBe(grey)
        expect(wrong).toEqual([])
      })

      test('a busy spinner keeps its gap', async ({ page }) => {
        for (const name of ['loading', 'loading-primary']) {
          const spinner = boxOf(page, 'button', name).locator(':is([data-part=spinner], .i-button__icon)').first()
          const colours = await spinner.evaluate((el) => {
            const style = getComputedStyle(el)
            return { left: style.borderLeftColor, right: style.borderRightColor, behind: getComputedStyle(el.parentElement!).backgroundColor }
          })
          // The gap is an edge that is not drawn: clear, or the colour of what is behind.
          expect(colours.right, name).not.toBe(colours.left)
          expect(colours.right === colours.behind || /,\s*0\)$/.test(colours.right), `${name} ${JSON.stringify(colours)}`).toBe(true)
        }
      })

      test('invalid differs from valid', async ({ page }) => {
        const lost: string[] = []
        for (const control of FIELD_CONTROLS) {
          const count = await differing(page, await shot(page, boxOf(page, control, 'default'), whole), await shot(page, boxOf(page, control, 'error'), whole))
          console.log(`INVALID\t${adapter}\t${scheme}\t${control}\t${count}`)
          // More than a name or a caret: a mark along the edge.
          if (count < 100) lost.push(`${control} (${count} pixels differ)`)
        }
        expect(lost).toEqual([])
      })

      test('focus shows on buttons and fields', async ({ page }) => {
        const hidden: string[] = []
        const targets = [['button', 'focus'], ['button', 'focus-primary'], ...FIELD_CONTROLS.flatMap((control) => [[control, 'focus'], [control, 'focus-error']])] as [string, string][]
        for (const [control, name] of targets) {
          const holder = page.locator(`[data-control="${control}"] [data-state="${name}"]`)
          await holder.scrollIntoViewIfNeeded()
          const at = (await holder.boundingBox())!
          const clip = { x: at.x - 6, y: at.y - 6, width: at.width + 12, height: at.height + 12 }
          const before = await page.screenshot({ animations: 'disabled', clip })
          await holder
            .locator('button, input:not([type=hidden]), textarea, select')
            .first()
            .evaluate((el) => (el as HTMLElement).focus({ focusVisible: true, preventScroll: true } as FocusOptions))
          // Past the transition of the outline.
          await page.waitForTimeout(250)
          const after = await page.screenshot({ animations: 'disabled', clip })
          // An outline that is at least 1px wide and not see-through.
          const outlined = await holder.evaluate((el) =>
            [...el.querySelectorAll('*')].some((node) => {
              const style = getComputedStyle(node)
              const alpha = /^rgba\(.*,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/.exec(style.outlineColor)
              return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 1 && Number(alpha?.[1] ?? alpha?.[2] ?? 1) === 1
            }),
          )
          const count = await differing(page, before, after)
          console.log(`FOCUS\t${adapter}\t${scheme}\t${control}\t${name}\t${count}\t${outlined}`)
          if (!outlined || count < 12) hidden.push(`${control}: ${name} (solid outline ${outlined}, ${count} pixels differ)`)
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
          await page.waitForTimeout(250)
        }
        expect(hidden).toEqual([])
      })

      // The list of plain HTML is the native one, which the browser draws.
      if (adapter !== 'html')
        test('the open list shows its edge, the row of the keyboard and a disabled row', async ({ page }) => {
          const combobox = page.locator('[data-state=list] [role=combobox]')
          await combobox.click()
          await page.keyboard.press('ArrowDown')
          const list = page.locator('[role=listbox]:visible').first()
          await list.waitFor()
          await page.waitForTimeout(400)
          const active = page.locator(`[id="${await combobox.getAttribute('aria-activedescendant')}"]`)
          const outline = await active.evaluate((el) => `${getComputedStyle(el).outlineStyle} ${getComputedStyle(el).outlineWidth}`)
          expect.soft(outline, 'the row of the keyboard').toBe('solid 2px')
          const edge = await list.evaluate((el) => `${getComputedStyle(el).borderTopStyle} ${getComputedStyle(el).borderTopWidth}`)
          expect.soft(edge, 'the edge of the list').toBe('solid 1px')
          const off = list.locator('[role=option][aria-disabled=true]')
          expect.soft(await off.evaluate((el) => getComputedStyle(el).color), 'a disabled row').toBe(await systemColour(page, 'GrayText'))
        })
    })
