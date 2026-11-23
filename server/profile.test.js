import { once } from 'node:events'
import { expect, test } from '@playwright/test'
import { createApp } from './app.js'

const newUserToken = 'a'.repeat(64)
const returningUserToken = 'b'.repeat(64)
const expiredToken = 'c'.repeat(64)
const unknownToken = 'd'.repeat(64)

const savedSettings = {
  displayName: 'Joe Bruin',
  username: 'samr',
  bio: 'Looking for UCLA gear.',
  visibility: 'friends',
  emailNotifications: true,
  area: 'Westwood',
}

// Two accounts share this test server. Only the second has saved settings.
function createTestRepository() {
  const tomorrow = new Date(Date.now() + 86_400_000)
  const yesterday = new Date(Date.now() - 86_400_000)
  const sessions = new Map([
    [newUserToken, { userId: 1, email: 'josie@example.test', expiresAt: tomorrow }],
    [returningUserToken, { userId: 2, email: 'joeb@example.test', expiresAt: tomorrow }],
    [expiredToken, { userId: 2, email: 'joeb@example.test', expiresAt: yesterday }],
  ])
  const settings = new Map([[2, savedSettings]])
  return {
    async findSession(token) { return sessions.get(token) ?? null },
    async findSettings(userId) { return settings.get(userId) ?? null },
  }
}

test.describe('GET /api/profile', () => {
  let server
  let url

  test.beforeAll(async () => {
    const app = createApp({ profileRepository: createTestRepository() })
    server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    url = `http://127.0.0.1:${server.address().port}/api/profile`
  })

  test.afterAll(async () => {
    if (server?.listening) {
      const closed = once(server, 'close')
      server.close()
      await closed
    }
  })

  function getProfile(request, token) {
    return request.get(url, { headers: token ? { Cookie: `access_token=${token}` } : {} })
  }

  test('returns default profile settings', async ({ request }) => {
    const response = await getProfile(request, newUserToken)
    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual({
      email: 'josie@example.test',
      displayName: '',
      username: '',
      bio: '',
      visibility: 'public',
      emailNotifications: false,
      area: '',
    })
  })

  test('returns saved profile settings', async ({ request }) => {
    const response = await getProfile(request, returningUserToken)
    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual({ email: 'joeb@example.test', ...savedSettings })
  })

  for (const [session, token] of [
    ['missing', undefined],
    ['unknown', unknownToken],
    ['expired', expiredToken],
  ]) {
    test(`rejects ${session} sessions`, async ({ request }) => {
      const response = await getProfile(request, token)
      expect(response.status()).toBe(401)
    })
  }
})
