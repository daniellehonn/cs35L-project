// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "VITE-EPERM-001"
// [GenAI Use] Prompt: "Investigate and fix the Vite EPERM dependency-cache rename warning seen during npm test."
// [GenAI Use] Model & effort: "GPT-6.0 Luna (Github Copilot). Reasoning effort: High."
// [GenAI Use] Context: "AGENTS.md, tests/home.spec.js, tests/profile.spec.js, and vite.config.js."
// [GenAI Use] Changes made/location: "Isolated this browser spec's Vite dependency cache in its beforeAll setup."
// [GenAI Use] Reflection: These changes were made when I was running the tests on my laptop (Windows) and ran into an EPERM error.
//                         I used GitHub Copilot Auto inside my IDE because I had a feeling the error was a simple debugging issue
//                         with the test and more likely a small issue than something high-level. Auto selected GPT-6.0 Luna on High
//                         reasoning.
//
//                         After reading the explanation and reviewing its code, the change was clear. The cache was shared before
//                         this small code change. When the specs ran, Vite would try editing the same cache file at the same time.
//
//                         The fix was simple: give each spec its own cache folder.
//
//                         This was done before site.spec.js and store-details.spec.js were created. They were added when Danielle merged
//                         her branch into main. Because I understood what the LLM's code did and why it was important, I also added the
//                         separate cache folders to those specs to prevent an error, although the tests passed locally without them.
//
//                         After the change, all 94 tests passed with 11 workers and no EPERM errors.
// [GenAI Use] Documentation -------

import { Buffer } from 'node:buffer'
import { expect, test } from '@playwright/test'
import { createServer } from 'vite'

let vite

test.beforeAll(async () => {
  // [GenAI Use] Prompt ID: "VITE-EPERM-001"
  // [GenAI Use] Prompt: "Isolate each browser spec's Vite dependency cache."
  // [GenAI Use] LLM Response Start
  vite = await createServer({
    cacheDir: 'node_modules/.vite-playwright-profile',
    server: { host: '127.0.0.1', port: 0 },
  })
  // [GenAI Use] LLM Response End
  await vite.listen()
})

test.afterAll(async () => {
  await vite?.close()
})

test('loads and saves profile', async ({ page }) => {
  const email = 'josie@example.test'
  const initialSettings = {
    displayName: 'Josie Bruin',
    username: 'josiebruin',
    bio: 'Shopping around campus.',
    visibility: 'friends',
    emailNotifications: true,
    area: 'Westwood',
  }
  let savedSettings = initialSettings

  await page.route('**/api/profile', async (route) => {
    const request = route.request()
    if (request.method() === 'PUT') {
      savedSettings = request.postDataJSON()
    } else if (request.method() !== 'GET') {
      return route.fulfill({ status: 405 })
    }
    return route.fulfill({ json: { ...savedSettings, email } })
  })

  await page.goto(new URL('/profile', vite.resolvedUrls.local[0]).href)
  const displayName = page.getByRole('textbox', { name: 'Display name' })

  // Shows settings from the API.
  await expect(displayName).toHaveValue(initialSettings.displayName)
  await expect(page.getByLabel('Username')).toHaveValue(initialSettings.username)
  await expect(page.getByLabel('Email address')).toHaveValue(email)
  await expect(page.getByLabel('Public bio')).toHaveValue(initialSettings.bio)
  await expect(page.getByLabel('Friends only')).toBeChecked()
  await expect(page.getByLabel('Email notifications')).toBeChecked()
  await expect(page.getByLabel('Preferred area')).toHaveValue(initialSettings.area)

  // Saves the edit with the other settings.
  const editedName = 'Josie B.'
  await displayName.fill(editedName)
  const [save] = await Promise.all([
    page.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/profile' && response.request().method() === 'PUT'),
    page.getByRole('button', { name: 'Save changes' }).click(),
  ])
  expect(save.request().postDataJSON()).toMatchObject({ ...initialSettings, displayName: editedName })

  await Promise.all([
    page.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/profile' && response.request().method() === 'GET'),
    page.reload(),
  ])
  await expect(displayName).toHaveValue(editedName)
})

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR4AWI6YKn9H4SZGKAAAAAA//+hBN/cAAAABklEQVQDADlKBEvDLolPAAAAAElFTkSuQmCC',
  'base64',
)

async function openProfileWithAvatar(page, avatarUrl = null) {
  const account = {
    email: 'josie@example.test',
    displayName: 'Josie Bruin',
    username: 'josiebruin',
    bio: '',
    visibility: 'public',
    emailNotifications: false,
    area: '',
    avatarUrl,
  }
  const uploads = []
  await page.route('**/api/profile', route => route.fulfill({ json: account }))
  await page.route('**/api/profile/avatar*', async route => {
    const request = route.request()
    if (request.method() === 'PUT') {
      uploads.push({ type: request.headers()['content-type'], body: request.postDataBuffer() })
      account.avatarUrl = '/api/profile/avatar?v=2'
      return route.fulfill({ json: account })
    }
    if (request.method() === 'DELETE') {
      account.avatarUrl = null
      return route.fulfill({ json: account })
    }
    return route.fulfill({ contentType: 'image/png', body: tinyPng })
  })
  await page.goto(new URL('/profile', vite.resolvedUrls.local[0]).href)
  return uploads
}

test('uploads a resized profile picture', async ({ page }) => {
  const uploads = await openProfileWithAvatar(page)
  const picture = page.getByRole('region', { name: 'Profile picture' })
  await expect(picture).toContainText('JB')

  await page.getByLabel('Upload photo').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: tinyPng })
  await expect(picture.locator('img')).toHaveAttribute('src', '/api/profile/avatar?v=2')
  expect(uploads).toHaveLength(1)
  expect(uploads[0].type).toBe('image/jpeg')
  expect([...uploads[0].body.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff])
})

test('removes the profile picture', async ({ page }) => {
  await openProfileWithAvatar(page, '/api/profile/avatar?v=1')
  const picture = page.getByRole('region', { name: 'Profile picture' })
  await expect(picture.locator('img')).toBeVisible()
  await picture.getByRole('button', { name: 'Remove' }).click()
  await expect(picture.locator('img')).toHaveCount(0)
  await expect(picture).toContainText('JB')
})

test('says when a file is not an image', async ({ page }) => {
  const uploads = await openProfileWithAvatar(page)
  await page.getByLabel('Upload photo').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') })
  await expect(page.getByRole('alert')).toHaveText('Please choose an image file.')
  expect(uploads).toHaveLength(0)
})

