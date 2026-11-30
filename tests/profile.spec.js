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
