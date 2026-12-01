import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { createApp } from './app.js'
import { pool } from './db.js'

const testDatabase = 'cs35l_profile_test'
const createdEmails = []
let server
let baseUrl

async function signUp(request) {
  const email = `logout-${randomBytes(12).toString('hex')}@example.test`
  createdEmails.push(email)
  const username = `user_${randomBytes(8).toString('hex')}`
  const response = await request.post(`${baseUrl}/api/signup`, {
    data: { email, password: 'secret123', displayName: 'Logout Tester', username },
  })
  expect(response.status()).toBe(200)
  const cookie = response.headers()['set-cookie'].split(';')[0]
  return { cookie, token: cookie.split('=')[1] }
}

function logout(request, cookie) {
  return request.post(`${baseUrl}/api/logout`, { headers: cookie ? { Cookie: cookie } : {} })
}

function getProfile(request, cookie) {
  return request.get(`${baseUrl}/api/profile`, { headers: { Cookie: cookie } })
}

test.describe('POST /api/logout', { tag: '@mysql' }, () => {
  test.beforeAll(async () => {
    if (process.env.MYSQL_DATABASE !== testDatabase) {
      throw new Error(`Set MYSQL_DATABASE=${testDatabase} to run the MySQL auth tests.`)
    }
    const [[row]] = await pool.query('SELECT DATABASE() AS dbName')
    expect(row.dbName).toBe(testDatabase)

    const schema = await readFile(new URL('./tables.sql', import.meta.url), 'utf8')
    for (const statement of schema.split(';')) {
      if (statement.trim()) await pool.query(statement)
    }

    server = createApp().listen(0, '127.0.0.1')
    await once(server, 'listening')
    baseUrl = `http://127.0.0.1:${server.address().port}`
  })

  test.afterAll(async () => {
    try {
      for (const email of createdEmails) {
        await pool.execute('DELETE FROM users WHERE email = ?', [email])
      }
    } finally {
      if (server?.listening) {
        const closed = once(server, 'close')
        server.close()
        await closed
      }
    }
  })

  test('deletes the session and clears the cookie', async ({ request }) => {
    const { cookie, token } = await signUp(request)
    const response = await logout(request, cookie)
    expect(response.status()).toBe(200)
    expect(response.headers()['set-cookie']).toMatch(/^access_token=;/)

    const [rows] = await pool.execute('SELECT token FROM sessions WHERE token = ?', [token])
    expect(rows).toHaveLength(0)
  })

  test('rejects the old cookie afterwards', async ({ request }) => {
    const { cookie } = await signUp(request)
    expect((await getProfile(request, cookie)).status()).toBe(200)

    await logout(request, cookie)
    expect((await getProfile(request, cookie)).status()).toBe(401)
  })

  test('succeeds without a session', async ({ request }) => {
    const response = await logout(request)
    expect(response.status()).toBe(200)
  })
})

test.describe('POST /api/signup', { tag: '@mysql' }, () => {
  test.beforeAll(async () => {
    if (process.env.MYSQL_DATABASE !== testDatabase) {
      throw new Error(`Set MYSQL_DATABASE=${testDatabase} to run the MySQL auth tests.`)
    }
    server = createApp().listen(0, '127.0.0.1')
    await once(server, 'listening')
    baseUrl = `http://127.0.0.1:${server.address().port}`
  })

  test.afterAll(async () => {
    try {
      for (const email of createdEmails) {
        await pool.execute('DELETE FROM users WHERE email = ?', [email])
      }
    } finally {
      if (server?.listening) {
        const closed = once(server, 'close')
        server.close()
        await closed
      }
    }
  })

  const newAccount = () => {
    const id = randomBytes(8).toString('hex')
    const email = `signup-${id}@example.test`
    createdEmails.push(email)
    return { email, password: 'secret123', displayName: 'Josie Bruin', username: `josie_${id}` }
  }

  test('saves the display name and username with the new account', async ({ request }) => {
    const account = newAccount()
    const response = await request.post(`${baseUrl}/api/signup`, { data: account })
    expect(response.status()).toBe(200)
    const cookie = response.headers()['set-cookie'].split(';')[0]

    const profile = await getProfile(request, cookie).then(r => r.json())
    expect(profile).toMatchObject({ email: account.email, displayName: 'Josie Bruin', username: account.username })
  })

  test('rejects a taken username without creating the account', async ({ request }) => {
    const owner = newAccount()
    expect((await request.post(`${baseUrl}/api/signup`, { data: owner })).status()).toBe(200)

    const second = { ...newAccount(), username: owner.username.toUpperCase() }
    const response = await request.post(`${baseUrl}/api/signup`, { data: second })
    expect(response.status()).toBe(409)
    expect(await response.json()).toEqual({ error: 'That username is unavailable.' })
    const [rows] = await pool.execute('SELECT id FROM users WHERE email = ?', [second.email])
    expect(rows).toHaveLength(0)
  })

  test('rejects an email that is already registered', async ({ request }) => {
    const owner = newAccount()
    await request.post(`${baseUrl}/api/signup`, { data: owner })
    const response = await request.post(`${baseUrl}/api/signup`, { data: { ...newAccount(), email: owner.email } })
    expect(response.status()).toBe(409)
    expect(await response.json()).toEqual({ error: 'User already registered' })
  })
})
