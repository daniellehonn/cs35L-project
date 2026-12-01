import { expect, test } from '@playwright/test'
import { createServer } from 'vite'
import { sampleStores } from './fixtures/stores.js'

const threadline = { ...sampleStores.find(store => store.name === 'Threadline Apparel'), website: 'https://threadline.test/' }
let vite

test.beforeAll(async () => {
  vite = await createServer({
    cacheDir: 'node_modules/.vite-playwright-store-details',
    server: { host: '127.0.0.1', port: 0 },
  })
  await vite.listen()
})

test.afterAll(async () => {
  await vite?.close()
})

test.beforeEach(async ({ page }) => {
  await page.route('**/api/stores/*', route => route.request().url().endsWith(`/api/stores/${threadline.id}`)
    ? route.fulfill({ json: threadline })
    : route.fulfill({ status: 404, json: { error: 'Store not found' } }))
})

const open = (page, id) => page.goto(new URL(`/stores/${id}`, vite.resolvedUrls.local[0]).href)

test('shows a store from the API', async ({ page }) => {
  await open(page, threadline.id)
  await expect(page.getByRole('heading', { name: threadline.name, level: 1 })).toBeVisible()
  await expect(page.getByText(threadline.location)).toBeVisible()
  await expect(page.getByText(threadline.hours)).toBeVisible()
  await expect(page.getByRole('link', { name: threadline.phone })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Website' })).toHaveAttribute('href', threadline.website)
})

test('says when a store does not exist', async ({ page }) => {
  await open(page, 999)
  await expect(page.getByRole('heading', { name: 'Store not found' })).toBeVisible()
})
