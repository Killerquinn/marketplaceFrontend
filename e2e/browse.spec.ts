import { expect, test, type Page } from '@playwright/test'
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

test.describe('banners', () => {
  const box = (page: Page) => page.getByRole('region', { name: 'Promotions' })
  const sizes = (page: Page, side: 'width' | 'height') =>
    box(page).getByRole('link').evaluateAll((links, key) => links.map((link) => Math.round(link.getBoundingClientRect()[key])), side)
  /** The index of the open banner, or -1 while something still moves. */
  const openIndex = async (page: Page, side: 'width' | 'height' = 'width') => {
    const all = await sizes(page, side)
    const folded = Math.min(...all)
    const open = all.findIndex((size) => size > folded * 3)
    return open >= 0 && all.every((size, i) => i === open || Math.abs(size - folded) <= 1) ? open : -1
  }

  test('open on hover and stay open after the cursor leaves', async ({ page }) => {
    await page.goto('/')
    const links = box(page).getByRole('link')
    await expect(links).toHaveCount(4)
    await expect.poll(() => openIndex(page)).toBe(0)

    for (const i of [2, 3, 1]) {
      await links.nth(i).hover()
      await expect.poll(() => openIndex(page)).toBe(i)
    }
    await page.getByRole('heading', { name: 'Best sellers' }).hover()
    await page.waitForTimeout(600)
    expect(await openIndex(page)).toBe(1)

    await links.nth(2).focus()
    await page.keyboard.press('Tab')
    await expect.poll(() => openIndex(page)).toBe(3)

    await links.nth(2).click()
    await expect(page).toHaveURL('/store?q=cyberpunk')
  })

  test('have a working picture and a title that fits, open or folded', async ({ page }) => {
    await page.goto('/')
    const github = box(page).getByRole('link', { name: 'Find me on GitHub' })
    await expect(github).toHaveAttribute('href', 'https://github.com/killerquinn')
    await expect(github).toHaveAttribute('target', '_blank')
    for (const image of await box(page).locator('img').all()) {
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    }
    for (const width of [360, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      await page.waitForTimeout(500)
      const cut = await box(page).locator('a > span > span').evaluateAll((titles) =>
        titles
          .filter((title) => title.scrollWidth > title.clientWidth || title.scrollHeight > title.closest('a')!.clientHeight)
          .map((title) => title.textContent),
      )
      expect(cut, `at ${width}px`).toEqual([])
    }
  })

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })

    test('the first tap opens and the second one follows the link', async ({ page }) => {
      await page.goto('/')
      const cyberpunk = box(page).getByRole('link', { name: 'Cyberpunk 2077' })
      await expect.poll(() => openIndex(page, 'height')).toBe(0)
      await cyberpunk.tap()
      await expect.poll(() => openIndex(page, 'height')).toBe(2)
      await expect(page).toHaveURL('/')
      await cyberpunk.tap()
      await expect(page).toHaveURL('/store?q=cyberpunk')
    })
  })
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
