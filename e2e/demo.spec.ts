import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

test.use({ baseURL: process.env.E2E_DEMO_URL })

const email = 'reviewer@test.com'

test('demo mode shows the code and the login link on the page, and logs neither', async ({ page, context }) => {
  await page.goto('/login')
  // Another address, because one email gets only 3 requests in a row.
  await page.getByLabel('Email').fill('stranger@test.com')
  await page.getByRole('button', { name: 'Get login link' }).click()
  const box = page.getByRole('status').filter({ hasText: 'Demo mode' })
  await expect(box).toContainText('Demo mode: no login link')
  await box.getByRole('button', { name: 'Create account' }).click()

  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Continue with email' }).click()
  await expect(box).toContainText(/Demo mode: your code is \d{6}/)
  await expect(page.getByText('we sent to')).toHaveCount(0)
  await expect(page.getByLabel('Code')).toHaveValue('')
  const code = (await page.getByTestId('demo-code').textContent())!
  await page.screenshot({ path: 'test-results/demo-code.png' })
  await page.getByLabel('Code').fill(code)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('button', { name: 'Account' })).toBeVisible()

  await context.clearCookies()
  await page.goto('/login?next=%2Forders')
  await page.getByRole('tab', { name: 'Create account' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Continue with email' }).click()
  await expect(box).toContainText('Demo mode: no code')
  await box.getByRole('button', { name: 'Log in' }).click()
  await page.getByRole('button', { name: 'Get login link' }).click()
  await expect(box).toContainText('Demo mode: your login link is here')
  await expect(page.getByText('Check your email')).toHaveCount(0)
  await page.screenshot({ path: 'test-results/demo-link.png' })
  const [second] = await Promise.all([context.waitForEvent('page'), box.getByRole('link', { name: 'here' }).click()])
  await second.getByRole('button', { name: 'Log in' }).click()
  await expect(second).toHaveURL('/')
  await expect(page).toHaveURL('/orders')

  const log = readFileSync(process.env.E2E_DEMO_API_LOG!, 'utf8')
  expect(log).toContain('DEMO MODE')
  expect(log).not.toContain(`"${code}"`)
  expect(log).not.toContain('token=')
})
