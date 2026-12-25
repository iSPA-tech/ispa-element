import { expect, type Page } from '@playwright/test'

// The line between two tiles is seen: the background of the second tile must not cover it.
export const gateActions: Array<(page: Page) => Promise<void>> = [
  async (page) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const second = page.locator('[aria-labelledby="band-three"] .ispa-stat-tile--cell').nth(1)
    const box = (await second.boundingBox())!
    const clip = { x: Math.floor(box.x) - 2, y: Math.round(box.y + box.height / 2), width: 5, height: 1 }
    const png = (await page.screenshot({ clip })).toString('base64')
    const colours = await page.evaluate(async (data) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
      const context = new OffscreenCanvas(image.width, 1).getContext('2d')!
      context.drawImage(image, 0, 0)
      const { data: bytes } = context.getImageData(0, 0, image.width, 1)
      return new Set(Array.from({ length: image.width }, (_, i) => bytes.slice(i * 4, i * 4 + 3).join())).size
    }, png)
    expect(colours).toBeGreaterThan(1)
  },
]
