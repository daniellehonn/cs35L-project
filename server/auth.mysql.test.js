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
  const response = await request.post(`${baseUrl}/api/signup`, { data: { email, password: 'secret123' } })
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
