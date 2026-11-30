import { Buffer } from 'node:buffer'
import { expect, test } from '@playwright/test'
import { createServer } from 'vite'

let vite

test.beforeAll(async () => {
  vite = await createServer({ server: { host: '127.0.0.1', port: 0 } })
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

