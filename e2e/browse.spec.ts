import { expect, test } from '@playwright/test'
import { addToCart } from './helpers'

test('filters live in the URL', async ({ page }) => {
  await page.goto('/store')
  await expect(page.getByTestId('product-card')).toHaveCount(24)
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByTestId('product-card')).toHaveCount(42)

  await page.getByRole('checkbox', { name: 'Xbox' }).check()
  await page.getByLabel('Highest price').fill('20')
  await page.getByRole('button', { name: 'Apply price' }).click()
  await page.getByLabel('Sort by').selectOption('price_asc')
  await expect(page).toHaveURL('/store?platform=xbox&max_price=2000&sort=price_asc')
  await expect(page.getByRole('button', { name: 'Remove filter Up to €20.00' })).toBeVisible()
  const shown = await page.getByTestId('product-card').allTextContents()

  await page.goto(page.url())
  await expect(page.getByRole('checkbox', { name: 'Xbox' })).toBeChecked()
  expect(await page.getByTestId('product-card').allTextContents()).toEqual(shown)

  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(page.getByText('Results found: 42')).toBeVisible()
  await page.goto('/store?q=zzzzzzzz')
  await expect(page.getByRole('heading', { name: 'Nothing found' })).toBeVisible()
  await page.goto('/store?sort=wrong')
  await expect(page.getByRole('heading', { name: "This didn't load" })).toBeVisible()
})

test('product pages without offers or without a product', async ({ page }) => {
  await page.goto('/product/hades-xbox-europe')
  await expect(page.getByText('Out of stock')).toBeVisible()
  await page.goto('/product/nope')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})

test('the homepage copes with missing blocks and a failed request', async ({ page }) => {
  const reply = { status: 200, json: { blocks: [] as unknown[] } }
  await page.route('**/api/homepage', (route) => route.fulfill(reply))
  await page.goto('/')
  await expect(page.getByRole('main').getByRole('link', { name: 'Go to the store' })).toBeVisible()

  await page.unroute('**/api/homepage')
  await page.route('**/api/homepage', (route) => route.fulfill({ status: 500, json: { error: 'internal error' } }))
  await page.reload()
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await page.unroute('**/api/homepage')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'New arrivals' })).toBeVisible()
})

test('hovering a card shows its two buttons', async ({ page }) => {
  await page.goto('/store?q=celeste')
  const card = page.getByTestId('product-card').first()
  const add = card.getByRole('button', { name: 'Add Celeste to cart' })
  await expect(add).not.toBeInViewport()

  await card.hover()
  await expect(add).toBeInViewport({ ratio: 1 })
  await expect(card.getByText('€4.99')).toBeInViewport({ ratio: 1 })
  await add.click()
  await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible()
  await add.click()
  await expect(page.getByRole('button', { name: 'Cart, 2 items' })).toBeVisible()

  await card.getByRole('link', { name: 'Offers' }).click()
  await expect(page).toHaveURL('/product/celeste-steam-global#offers')
  await expect(page.getByTestId('offer').first()).toBeInViewport()
})

test('banners link into the shop and to other sites', async ({ page }) => {
  await page.goto('/')
  const banners = page.getByRole('region', { name: 'Promotions' })
  const promo = banners.getByRole('link', { name: 'New promocodes!' })
  await expect(promo).toHaveAttribute('href', 'https://github.com/killerquinn')
  await expect(promo).toHaveAttribute('target', '_blank')
  await expect(banners.getByRole('link')).toHaveCount(4)
  for (const width of [360, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    const fits = (title: Element) => title.scrollWidth <= title.clientWidth
    for (const title of await banners.locator('a > span > span').all()) {
      expect(await title.evaluate(fits), `${await title.textContent()} at ${width}px`).toBe(true)
    }
  }
  for (const image of await banners.locator('img').all()) {
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  }
})

test('nothing is wider than a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await addToCart(page, 'the-witcher-3-wild-hunt-goty-steam-europe')
  for (const path of ['/', '/store', '/product/the-witcher-3-wild-hunt-goty-steam-europe', '/cart', '/checkout', '/login']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360)
  }
  await page.goto('/')
  await page.getByRole('button', { name: 'Cart, 1 item' }).click()
  await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 })
})
