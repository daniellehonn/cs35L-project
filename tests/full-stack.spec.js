// This file is code reuse heaven. Signed Juan Ventura-Romero @ 3:33 am Thursday 12/3/2026

import { expect, test } from '@playwright/test'
import { createServer } from 'vite'
import { createApp } from '../server/app.js'
import { pool } from '../server/db.js'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { env } from 'node:process'

let api
let vite
let baseURL

test.beforeAll(async () => {
  const testDatabase = 'cs35l_profile_test'
  if (env.MYSQL_DATABASE !== testDatabase) {
    throw new Error(`Set MYSQL_DATABASE=${testDatabase} to run the full-stack tests.`)
  }
  const [[row]] = await pool.query('SELECT DATABASE() AS dbName')
  expect(row.dbName).toBe(testDatabase)

  const schema = await readFile(new URL('../server/tables.sql', import.meta.url), 'utf8')
  for (const statement of schema.split(';')) {
    if (statement.trim()) await pool.query(statement)
  }

  api = createApp().listen(0, '127.0.0.1')
  await once(api, 'listening')

  vite = await createServer({
    cacheDir: 'node_modules/.vite-playwright-full-stack', // You see AI taught me this a while back, when my tests were failing. Now I write this myself.
    server: {
      host: '127.0.0.1',
      port: 0,
      proxy: {
        '/api': `http://127.0.0.1:${api.address().port}`,
      },
    },
  })
  await vite.listen()
  baseURL = vite.resolvedUrls.local[0]
})

test.afterAll(async () => {
  await vite?.close()
  if (api) await new Promise(resolve => api.close(resolve))
  await pool.end()
})

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR4AWI6YKn9H4SZGKAAAAAA//+hBN/cAAAABklEQVQDADlKBEvDLolPAAAAAElFTkSuQmCC',
  'base64',
)

async function signUp(page) {
  const username = `e2e${randomUUID().slice(0, 8)}`

  await page.goto(new URL('/signup', baseURL).href)
  await page.getByRole('button', { name: 'Need an account? Sign up' }).click()
  await page.getByLabel('Display name').fill('Playwright Tester')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Email').fill(`${username}@example.test`)
  await page.getByLabel('Password').fill('test-password-123')
  await page.getByRole('button', { name: 'Sign up', exact: true }).click()

  await expect(page.getByRole('link', { name: 'Profile settings' })).toBeVisible()
}

// A combination of "signing up asks for a display name and username and goes to the homepage signed in"
// from site.spec.js with "uploads a resized profile picture" from profile.spec.js.
// Code reuse because I didn't want to write more tests for an end2end test.
test('keeps an uploaded avatar after reload', { tag: '@mysql' }, async ({ page }) => {
  await signUp(page)
  const profile = page.getByRole('link', { name: 'Profile settings' })
  await profile.click()

  await page.getByLabel('Upload photo').setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: tinyPng,
  })

  const avatar = profile.locator('img')
  await expect(avatar).toHaveAttribute('src', /\/api\/profile\/avatar/)

  await page.reload()
  await expect(avatar).toHaveAttribute('src', /\/api\/profile\/avatar/)
  await expect.poll(() => avatar.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
})

// Reuses "signing up asks for a display name and username and goes to the homepage signed in"
// and the search steps from "filters by search and category" in site.spec.js.
// Also uses code of "posts a review and shows it first, then hides the form" from store-reviews.spec.js.
// Code reuse because I didn't want to write more tests for an end2end test.
test('finds a store and keeps a posted review after reload', { tag: '@mysql' }, async ({ page }) => {
  const storeName = `Juniper Vintage ${randomUUID().slice(0, 8)}`
  await pool.execute(
    `INSERT INTO stores (place_id, name, categories, neighborhood, lat, lon)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [randomUUID(), storeName, JSON.stringify(['commercial.second_hand']), 'Silver Lake', 34.086, -118.27],
  )

  await signUp(page)
  await page.getByRole('link', { name: 'Directory' }).click()
  await page.getByRole('searchbox', { name: /search stores/i }).fill(storeName)
  await page.getByRole('link', { name: new RegExp(storeName) }).click()
  await expect(page.getByRole('heading', { name: storeName })).toBeVisible()

  const reviewText = 'Unique vintage pieces.'
  await page.getByRole('textbox', { name: /review/i }).fill(reviewText)
  await page.getByRole('button', { name: 'Post review' }).click()
  await expect(page.getByText(reviewText, { exact: true })).toBeVisible()

  await page.reload()
  await expect(page.getByText(reviewText, { exact: true })).toBeVisible()
})
