import { expect, test, type BrowserContext, type Page } from '@playwright/test'

// What the Blade `embed` asks of third parties, seen on the network of a real browser. The pages are apps/docs/src/behaviour/embed-privacy*.blade.php;
// render-examples.php writes each one twice: as a site that changes nothing renders it, and with `ispa-element.embed.youtube_poster` off
// (`*.site-off.html`). Nothing leaves the machine: every request to another host is answered here, and the dead proxy stops whatever
// the route does not see (a preconnect, for one).
test.use({ serviceWorkers: 'block', proxy: { server: 'http://127.0.0.1:9', bypass: 'localhost' } })

const picture = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
const player = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`
const BARE_FRAME = 'https://embed.example.test/frame'
const PROVIDERS = {
  youtube: { name: 'Play video: YouTube', original: 'https://www.youtube.com/watch?v=plainVideo1', loads: player('plainVideo1') },
  vimeo: { name: 'Play video: Vimeo', original: 'https://vimeo.com/76979871', loads: 'https://player.vimeo.com/video/76979871?autoplay=1' },
  map: { name: 'Show map: Map', original: 'https://www.google.com/maps/search/?api=1&query=Hue%20Citadel', loads: 'https://www.google.com/maps/embed/v1/place?key=K&q=Hue+Citadel' },
  page: { name: 'Show content: Calendar', original: 'https://embed.example.test/calendar', loads: 'https://embed.example.test/calendar' },
}
const SITES = [
  { site: 'default', file: '', pictureOfPlain: [picture('plainVideo1')] },
  { site: 'youtube_poster=false', file: '.site-off', pictureOfPlain: [] as string[] },
]
const urlOf = (page: string, file: string) => `/blade/behaviour/${page}${file}.html`

/** Answers every request to another host with a small page or picture and keeps its address. */
async function mockThirdParties(context: BrowserContext): Promise<string[]> {
  const asked: string[] = []
  await context.route('**/*', (route) => {
    const request = route.request()
    if (new URL(request.url()).hostname === 'localhost') return route.continue()
    asked.push(request.url())
    return request.resourceType() === 'image'
      ? route.fulfill({ contentType: 'image/gif', body: Buffer.from('R0lGODlhAQABAAAAACw=', 'base64') })
      : route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>mocked</title>' })
  })
  return asked
}

/** Lets a lazy load or a late script start its request, so that one too many is seen. */
async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(400)
  await page.evaluate(() => scrollTo(0, 0))
}

/** Opens a page and waits until the script of every facade has run. */
async function open(page: Page, url: string): Promise<void> {
  await page.goto(url)
  const facades = page.locator('[data-part="facade"]')
  await expect(facades.first()).toHaveAttribute('role', 'button')
  for (const facade of await facades.all()) await expect(facade, 'a lazy picture loads only near the screen').toBeInViewport()
  await settle(page)
}

/**
 * Third-party addresses in anything a browser loads by itself, which the network alone does not show for a lazy or a late load.
 * The embed without a facade is left out: its frame is meant to load with the page.
 */
function thirdPartyInDom(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    const external = (value: string) => [...value.matchAll(/(?:https?:)?\/\/[^\s"'),]+/g)].map((match) => match[0]).filter((url) => new URL(url, location.href).hostname !== 'localhost')
    for (const element of document.querySelectorAll('*')) {
      if (element.closest('#page-frame')) continue
      const values = ['src', 'srcset', 'imagesrcset', 'poster', 'data', 'background', 'style'].map((name) => [name, element.getAttribute(name) ?? ''])
      if (element.tagName === 'LINK') values.push(['link href', element.getAttribute('href') ?? ''])
      for (const pseudo of [null, '::before', '::after']) values.push(['background-image', getComputedStyle(element, pseudo).backgroundImage])
      for (const [name, value] of values) for (const url of external(value!)) found.push(`${element.tagName.toLowerCase()} ${name} ${url}`)
    }
    return found
  })
}

/** A real press of the mouse in the middle of the control. */
async function mousePress(page: Page, name: string): Promise<void> {
  const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
}

/** What a press asked for: the frame is there and nothing else follows it. */
async function askedByPress(page: Page, asked: string[], press: () => Promise<void>, frame: string): Promise<string[]> {
  const before = asked.length
  await press()
  await expect.poll(() => asked.slice(before)).toContain(frame)
  await settle(page)
  return asked.slice(before)
}

for (const { site, file, pictureOfPlain } of SITES) {
  test(`${site}: the requests to third parties of a page load`, async ({ page, context }) => {
    const asked = await mockThirdParties(context)
    await open(page, urlOf('embed-privacy', file))
    // The setting is about the YouTube picture alone: Vimeo, the map and the pages ask for the same under both.
    expect([...asked].sort()).toEqual([BARE_FRAME, ...pictureOfPlain].sort())
    expect(await thirdPartyInDom(page)).toEqual(pictureOfPlain.map((url) => `img src ${url}`))
    if (file) expect(asked.filter((url) => /youtube|ytimg|google|ggpht|doubleclick/.test(new URL(url).hostname))).toEqual([])
  })

  for (const [provider, { name, original, loads }] of Object.entries(PROVIDERS)) {
    test(`${site}: a mouse press on the ${provider} facade asks for its player and nothing else`, async ({ page, context }) => {
      const asked = await mockThirdParties(context)
      await open(page, urlOf('embed-privacy', file))
      await expect(page.locator(`#${provider} [data-part="facade"]`)).toHaveAttribute('href', original)
      expect(await askedByPress(page, asked, () => mousePress(page, name), loads)).toEqual([loads])
      await expect(page.locator(`#${provider} iframe`)).toHaveAttribute('src', loads)
      expect(page.url()).toContain('/blade/behaviour/')
    })

    for (const key of ['Enter', 'Space']) {
      test(`${site}: ${key} on the ${provider} facade asks for its player and nothing else`, async ({ page, context }) => {
        const asked = await mockThirdParties(context)
        await open(page, urlOf('embed-privacy', file))
        const facade = page.getByRole('button', { name, exact: true })
        // The first facade of the page is reached with Tab, the way a keyboard reaches it; the others are focused.
        if (provider === 'youtube') await page.keyboard.press('Tab')
        else await facade.focus()
        await expect(facade).toBeFocused()
        expect(await askedByPress(page, asked, () => page.keyboard.press(key), loads)).toEqual([loads])
        await expect(page.locator(`#${provider} iframe`)).toHaveAttribute('src', loads)
        expect(page.url()).toContain('/blade/behaviour/')
      })
    }
  }
}

test('site setting on, one tag turned off: that embed asks for nothing and the one without the attribute keeps the picture', async ({ page, context }) => {
  const asked = await mockThirdParties(context)
  await open(page, urlOf('embed-privacy-tags', ''))
  expect([...asked].sort()).toEqual([picture('absentVide1'), picture('tagOnVideo1')].sort())
  await expect(page.locator('#off img, #off iframe')).toHaveCount(0)
  await expect(page.locator('#absent img')).toHaveAttribute('src', picture('absentVide1'))
})

test('precedence: the attribute of a tag wins over the site setting', async ({ page, context }) => {
  const asked = await mockThirdParties(context)
  const table = [
    { file: '', embed: 'absent', id: 'absentVide1', loads: true },
    { file: '', embed: 'on', id: 'tagOnVideo1', loads: true },
    { file: '', embed: 'off', id: 'tagOffVideo', loads: false },
    { file: '.site-off', embed: 'absent', id: 'absentVide1', loads: false },
    { file: '.site-off', embed: 'on', id: 'tagOnVideo1', loads: true },
    { file: '.site-off', embed: 'off', id: 'tagOffVideo', loads: false },
  ]
  for (const file of ['', '.site-off']) {
    asked.length = 0
    await open(page, urlOf('embed-privacy-tags', file))
    const rows = table.filter((row) => row.file === file)
    for (const { embed, id, loads } of rows) {
      const label = `site${file || ' default'}, ${embed}`
      expect(asked.filter((url) => url.includes(id)), label).toEqual(loads ? [picture(id)] : [])
      await expect(page.locator(`#${embed} img`), label).toHaveCount(loads ? 1 : 0)
    }
    // Nothing besides the pictures of the table.
    expect([...asked].sort()).toEqual(rows.filter((row) => row.loads).map((row) => picture(row.id)).sort())
  }
})

test('site setting off, one tag turned on: after a press on each, only players are asked for', async ({ page, context }) => {
  const asked = await mockThirdParties(context)
  await open(page, urlOf('embed-privacy-tags', '.site-off'))
  for (const [name, id] of [['Play video: No attribute', 'absentVide1'], ['Play video: Turned on', 'tagOnVideo1'], ['Play video: Turned off', 'tagOffVideo']]) {
    expect(await askedByPress(page, asked, () => mousePress(page, name!), player(id!))).toEqual([player(id!)])
  }
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('youtube_poster=false: the facades are links, nothing is asked for before a press, and a press leaves for the original address', async ({ page, context }) => {
    const asked = await mockThirdParties(context)
    await page.goto(urlOf('embed-privacy', '.site-off'))
    await settle(page)
    expect(asked).toEqual([BARE_FRAME])
    expect(await thirdPartyInDom(page)).toEqual([])
    for (const [provider, { name, original }] of Object.entries(PROVIDERS)) {
      await expect(page.locator(`#${provider}`).getByRole('link', { name, exact: true })).toHaveAttribute('href', original)
      await expect(page.locator(`#${provider}`).locator('img, iframe')).toHaveCount(0)
    }
    const before = asked.length
    await page.locator('#youtube [data-part="facade"]').click()
    await expect(page).toHaveURL(PROVIDERS.youtube.original)
    expect(asked.slice(before)).toEqual([PROVIDERS.youtube.original])
  })

  test('default: the picture is asked for with the page', async ({ page, context }) => {
    const asked = await mockThirdParties(context)
    await page.goto(urlOf('embed-privacy', ''))
    await settle(page)
    expect([...asked].sort()).toEqual([BARE_FRAME, picture('plainVideo1')].sort())
  })
})
