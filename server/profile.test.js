import { once } from 'node:events'
import { expect, test } from '@playwright/test'
import { createApp } from './app.js'

const newUserToken = 'a'.repeat(64)
const returningUserToken = 'b'.repeat(64)
const expiredToken = 'c'.repeat(64)
const unknownToken = 'd'.repeat(64)

const savedSettings = {
  displayName: 'Joe Bruin',
  username: 'JoeB',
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
  const settings = new Map([[2, { ...savedSettings }]])
  return {
    async findSession(token) { return sessions.get(token) ?? null },
    async findSettings(userId) { return settings.get(userId) ?? null },
    async saveSettings(userId, values) {
      // Usernames MUST be Unique.
      for (const [ownerId, profile] of settings) {
        if (ownerId !== userId && values.username &&
            profile.username.toLowerCase() === values.username.toLowerCase()) {
          const error = new Error('Username already in use')
          error.code = 'ER_DUP_ENTRY'
          throw error
        }
      }
      settings.set(userId, { ...values })
    },
  }
}

let server
let url

test.beforeEach(async () => {
  const app = createApp({ profileRepository: createTestRepository() })
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = `http://127.0.0.1:${server.address().port}/api/profile`
})

test.afterEach(async () => {
  if (server?.listening) {
    const closed = once(server, 'close')
    server.close()
    await closed
  }
})

function getProfile(request, token) {
  return request.get(url, { headers: token ? { Cookie: `access_token=${token}` } : {} })
}

test.describe('GET /api/profile', () => {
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

test.describe('PUT /api/profile', () => {
  const settings = {
    displayName: 'Josie Bruin',
    username: 'josieb',
    bio: 'Shopping for vintage UCLA gear.',
    visibility: 'friends',
    emailNotifications: true,
    area: 'Westwood',
  }

  function saveProfile(request, token, data) {
    return request.put(url, { headers: token ? { Cookie: `access_token=${token}` } : {}, data })
  }

  async function readProfile(request, token) {
    const response = await getProfile(request, token)
    expect(response.status()).toBe(200)
    return response.json()
  }

  test('save all settings', async ({ request }) => {
    const response = await saveProfile(request, newUserToken, settings)
    expect(response.status()).toBe(200)
    const expected = { email: 'josie@example.test', ...settings }
    expect(await response.json()).toEqual(expected)
    expect(await readProfile(request, newUserToken)).toEqual(expected)
  })

  test('update a profile without affecting other accounts', async ({ request }) => {
    const otherProfile = await readProfile(request, returningUserToken)
    const first = await saveProfile(request, newUserToken, settings)
    expect(first.status()).toBe(200)

    const edited = { ...settings, bio: 'Looking for denim.', emailNotifications: false }
    const second = await saveProfile(request, newUserToken, edited)
    expect(second.status()).toBe(200)
    expect(await readProfile(request, newUserToken)).toEqual({ email: 'josie@example.test', ...edited })
    expect(await readProfile(request, returningUserToken)).toEqual(otherProfile)
  })

  for (const [session, token] of [
    ['missing', undefined],
    ['unknown', unknownToken],
    ['expired', expiredToken],
  ]) {
    test(`rejects ${session} sessions`, async ({ request }) => {
      const response = await saveProfile(request, token, settings)
      expect(response.status()).toBe(401)
    })
  }

  test('rejects invalid visibility', async ({ request }) => {
    const before = await readProfile(request, returningUserToken)
    const response = await saveProfile(request, returningUserToken, {
      ...savedSettings, bio: 'A new bio', visibility: 'invalid',
    })
    expect(response.status()).toBe(400)
    expect(await readProfile(request, returningUserToken)).toEqual(before)
  })

  test('rejects taken usernames', async ({ request }) => {
    const before = await readProfile(request, newUserToken)
    const owner = await readProfile(request, returningUserToken)
    const response = await saveProfile(request, newUserToken, {
      ...settings, username: owner.username.toUpperCase(),
    })
    expect(response.status()).toBe(409)
    expect(await readProfile(request, newUserToken)).toEqual(before)
    expect(await readProfile(request, returningUserToken)).toEqual(owner)
  })

  //Author: Juan Ventura-Romero (Juan-V-Tech)
  //Note to Team: Can we pick between/a mix of these design options 
  // A: decide to make their email their default username unless they change it.
  // B: make them pick a user name at sign-up
  // C: Enforce a username for users at all times?
  test('requires a username to save profile settings', async ({ request }) => {
    for (const token of [newUserToken, returningUserToken]) {
      const before = await readProfile(request, token)
      // An undefined username is omitted from the JSON request.
      for (const username of [undefined, '', '   ']) {
        const response = await saveProfile(request, token, { ...settings, username })
        expect(response.status()).toBe(400)
        expect(await readProfile(request, token)).toEqual(before)
      }
    }
  })
})
