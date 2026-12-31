import { expect, test } from '@playwright/test'
import { addToCart, placeOrder, readEmail, sql } from './helpers'

test.describe.configure({ mode: 'serial' })

const email = 'buyer@test.com'
const session = 'test-results/session.json'
const guestCart = () => localStorage.getItem('abene.guest-cart')

test('a new customer searches, creates an account at checkout, pays and gets the keys', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Best sellers' })).toBeVisible()

  await page.getByRole('textbox', { name: 'Search products' }).fill('eldn ring')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/store?q=eldn+ring')
  await expect(page.getByLabel('Sort by')).toHaveValue('relevance')
  await page.getByTestId('product-card').first().click()
  await expect(page).toHaveURL(/\/product\/elden-ring/)

  await addToCart(page, 'elden-ring-steam-global', 2)
  await page.getByRole('button', { name: 'Cart, 2 items' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'View cart' }).click()
  await expect(page.getByTestId('cart-total')).toHaveText('€69.98')
  await page.getByRole('link', { name: 'Proceed to checkout' }).click()

  await expect(page.getByRole('button', { name: 'Place order' })).toBeDisabled()
  await page.getByRole('tab', { name: 'Create account' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Continue with email' }).click()
  await page.getByLabel('Code').fill('000000')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('alert')).toHaveText('Invalid or expired code')
  await page.getByLabel('Code').fill(await readEmail(email, 'code'))
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page.getByRole('heading', { name: 'You are logged in' })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/checkout')
  await expect.poll(() => page.evaluate(guestCart)).toBeNull()

  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByRole('timer')).toHaveText(/^1[45]:\d\d$/)
  await expect(page.getByTestId('key')).toHaveCount(0)
  await page.getByRole('button', { name: 'Pay €69.98' }).click()

  await expect(page.getByTestId('key')).toHaveCount(2)
  await page.getByRole('button', { name: 'Copy key' }).first().click()
  const key = await page.getByTestId('key').first().textContent()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(key)

  await page.reload()
  await expect(page.getByTestId('key')).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Cart, 0 items' })).toBeVisible()
  await page.getByRole('link', { name: 'All my orders' }).click()
  await expect(page.getByTestId('order-row')).toContainText('Paid')

  await page.context().storageState({ path: session })
})

test('the first tab continues after the link is opened in another one, and the cart is merged once', async ({ page, context }) => {
  await addToCart(page, 'hades-steam-global', 2)
  await page.goto('/orders')
  await expect(page).toHaveURL('/login?next=%2Forders')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Get login link' }).click()
  await expect(page.getByText('Check your email')).toBeVisible()

  const second = await context.newPage()
  const link = await readEmail(email, 'link')
  const requests: string[] = []
  second.on('request', (request) => requests.push(request.url()))
  await second.goto(link)
  const button = second.getByRole('button', { name: 'Log in' })
  await expect(button).toBeVisible()
  expect(requests.some((url) => url.endsWith('/api/auth/magic'))).toBe(false)
  await button.click()
  await expect(second).toHaveURL('/')

  await expect(page).toHaveURL('/orders')
  await expect(page.getByTestId('order-row')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Cart, 2 items' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Cart, 2 items' })).toBeVisible()

  await second.goto(link)
  await second.getByRole('button', { name: 'Log in' }).click()
  await expect(second.getByRole('heading', { name: "This link doesn't work" })).toBeVisible()
})

test.describe('logged in', () => {
  test.use({ storageState: session })

  // Starts with the 2 Hades keys from the previous test.
  test('a declined payment brings the items back to the cart', async ({ page }) => {
    await placeOrder(page)
    // The mock provider accepts everything, so the refusal is faked. The real order stays pending.
    await page.route('**/api/orders/*/pay', (route) => route.fulfill({ status: 402, json: { error: 'payment declined' } }))
    await page.getByRole('button', { name: /^Pay/ }).click()
    await expect(page).toHaveURL('/cart')
    await expect(page.getByText('Payment declined')).toBeVisible()
    await expect(page.getByTestId('cart-line')).toContainText('Hades')
    await expect(page.getByLabel('Quantity', { exact: true })).toHaveText('2')
  })

  test('an unpaid order blocks a new one, and expires by itself', async ({ page }) => {
    await page.goto('/checkout')
    await page.getByRole('button', { name: 'Place order' }).click()
    await expect(page.getByRole('alert')).toContainText('You have an unpaid order')

    sql(`UPDATE digital_keys SET reserved_until = now() + interval '5 seconds' WHERE status = 'reserved';
         UPDATE orders SET expires_at = now() + interval '5 seconds' WHERE status = 'pending'`)
    await page.getByRole('link', { name: 'Go to the unpaid order' }).click()
    await expect(page.getByRole('timer')).toHaveText(/^0:0\d$/)
    await expect(page.getByText("This order wasn't paid in time")).toBeVisible({ timeout: 20_000 })

    await page.getByRole('button', { name: 'Add items back to cart' }).click()
    await expect(page).toHaveURL('/cart')
    await expect(page.getByLabel('Quantity', { exact: true })).toHaveText('4')
  })

  test('items that sell out during checkout are named and marked in the cart', async ({ page }) => {
    await page.goto('/checkout')
    await expect(page.getByRole('button', { name: 'Place order' })).toBeEnabled()
    const hadesKeys = `offer_id IN (SELECT offer_id FROM cart_items) AND status = 'available'`
    sql(`UPDATE digital_keys SET status = 'sold', sold_at = now()
         WHERE ${hadesKeys} AND id NOT IN (SELECT id FROM digital_keys WHERE ${hadesKeys} LIMIT 1)`)
    await page.getByRole('button', { name: 'Place order' }).click()
    await expect(page.getByRole('alert')).toContainText('Hades: you want 4, only 1 left')

    await page.getByRole('link', { name: 'Update your cart' }).first().click()
    await expect(page.getByRole('button', { name: 'Proceed to checkout' })).toBeDisabled()
    await expect(page.getByTestId('cart-total')).toHaveText('€0.00')
    await page.getByRole('button', { name: 'Change to 1' }).click()
    await expect(page.getByTestId('cart-total')).toHaveText('€9.99')
    await page.getByRole('button', { name: 'Remove Hades' }).click()
    await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible()
  })

  test('a session that ended sends the user to login, and logging out works', async ({ page }) => {
    await page.goto('/orders')
    await expect(page.getByTestId('order-row').first()).toBeVisible()
    await page.getByRole('button', { name: 'Account' }).click()
    await page.getByRole('button', { name: 'Log out' }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL('/login?next=%2Forders')
  })
})
