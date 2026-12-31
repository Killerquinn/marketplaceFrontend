import { expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

/** Locally the backend writes emails to its log. Returns the newest one for this address. */
export async function readEmail(to: string, field: 'code' | 'link'): Promise<string> {
  let found: string | undefined
  await expect
    .poll(() => {
      const lines = readFileSync(process.env.E2E_API_LOG!, 'utf8').split('\n')
      const line = lines.findLast((text) => text.includes(`"to": "${to}"`) && text.includes(`"${field}": "`))
      found = line?.match(new RegExp(`"${field}": "([^"]+)"`))?.[1]
      return found
    })
    .toBeTruthy()
  return found!
}

export function sql(query: string) {
  execFileSync('psql', [process.env.E2E_DSN!, '-v', 'ON_ERROR_STOP=1', '-qc', query])
}

export async function addToCart(page: Page, slug: string, times = 1) {
  await page.goto(`/product/${slug}`)
  const count = page.getByRole('button', { name: /^Cart, / })
  const before = Number((await count.getAttribute('aria-label'))?.match(/\d+/)?.[0])
  for (let i = 1; i <= times; i++) {
    await page.getByTestId('offer').first().getByRole('button', { name: 'Add to cart' }).click()
    await expect(count).toHaveAccessibleName(new RegExp(`^Cart, ${before + i} `))
  }
}

export async function placeOrder(page: Page) {
  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/)
}
