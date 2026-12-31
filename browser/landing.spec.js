import { expect, test } from '@playwright/test'

// The smallest comfortable tap size, in CSS pixels.
const TAP = 40

test.beforeEach(async ({ context }) => {
  // City photos and map tiles come from other sites; the tests don't need them.
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) =>
      route.request().url().endsWith('/styles/liberty')
        ? route.fulfill({ json: { version: 8, sources: {}, layers: [] } })
        : route.abort(),
  )
})

async function openLanding(page) {
  await page.goto('/?scenario=default')
  await expect(page.getByText('Average of 3 live outdoor monitors')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

test('text stays inside its card and the page never scrolls sideways', async ({ page }) => {
  await openLanding(page)
  const result = await page.evaluate(() => {
    const spilled = []
    const walker = document.createTreeWalker(
      document.querySelector('main'),
      window.NodeFilter.SHOW_TEXT,
    )
    let checked = 0
    while (walker.nextNode()) {
      const text = walker.currentNode
      let box = text.parentElement
      // Text inside an SVG icon is never drawn
      if (!text.data.trim() || !box.checkVisibility() || box.closest('.sr-only, svg')) continue
      while (box !== document.body && !parseFloat(getComputedStyle(box).borderLeftWidth))
        box = box.parentElement
      const range = document.createRange()
      range.selectNodeContents(text)
      const inner = range.getBoundingClientRect()
      const outer = box.getBoundingClientRect()
      checked += 1
      if (inner.left < outer.left || inner.right > outer.right) spilled.push(text.data)
    }
    const { scrollWidth, clientWidth } = document.documentElement
    return { checked, spilled, sideways: scrollWidth - clientWidth }
  })
  expect(result.checked).toBeGreaterThan(20)
  expect(result.spilled).toEqual([])
  expect(result.sideways).toBe(0)
})

test('each reading and its unit share one line', async ({ page }) => {
  await openLanding(page)
  for (const unit of ['°C', 'µg/m³']) {
    const lines = await page
      .getByRole('region', { name: 'Air in your city' })
      .getByText(unit, { exact: true })
      .evaluate((el) => {
        const line = el.parentElement
        return line.offsetHeight / parseFloat(getComputedStyle(line).lineHeight)
      })
    expect(lines, unit).toBeLessThan(1.5)
  }
})

test('buttons and links are big enough to tap', async ({ page }) => {
  await openLanding(page)
  const small = await page.evaluate((tap) => {
    // A whole card opens its dialog, and photo credits are links in a sentence.
    const controls = [...document.querySelectorAll('header a, header button, main a, main button')]
    return controls
      .filter((el) => el.checkVisibility() && !el.closest('article, details'))
      .map((el) => ({ name: el.textContent || el.ariaLabel, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width < tap || box.height < tap)
      .map(({ name, box }) => `${name} ${box.width}x${box.height}`)
  }, TAP)
  expect(small).toEqual([])
})

test('a card opens on tap, scrolls under a fixed title and closes flat', async ({ page }) => {
  await openLanding(page)
  const card = page.locator('article').filter({ hasText: 'Everything is open source' })
  await expect(card.locator('.lucide-chevron-right')).toBeVisible()
  await card.getByRole('button', { name: 'Contribute' }).tap()

  const dialog = page.getByRole('dialog', { name: 'Contribute' })
  await expect(dialog).toBeVisible()
  // Let the card finish turning before measuring it
  await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))

  const close = dialog.getByRole('button', { name: 'Close' })
  const last = dialog.getByText('The contributing guide shows how to build')
  await last.evaluate((el) => el.scrollIntoView({ block: 'end' }))
  await expect(last).toBeInViewport()
  await expect(dialog.getByRole('heading', { name: 'Contribute' })).toBeInViewport({ ratio: 1 })

  const button = await close.boundingBox()
  const scroller = await dialog.locator('.overflow-y-auto').boundingBox()
  expect(button.height).toBeGreaterThanOrEqual(TAP)
  expect(scroller.y).toBeGreaterThanOrEqual(button.y + button.height)

  await close.tap()
  await expect(dialog).toBeHidden()
  await expect(card).not.toHaveAttribute('data-flipped')
  await expect(card).toHaveCSS('scale', 'none')
})

test('the bigger header buttons stay on the landing page', async ({ page }) => {
  await openLanding(page)
  const dashboard = page.getByRole('banner').getByRole('link', { name: 'Dashboard' })
  await expect(dashboard).toHaveCSS('height', '40px')
  for (const path of ['/map', '/version']) {
    await page.goto(path)
    await expect(dashboard, path).toHaveCSS('height', '32px')
  }
})
