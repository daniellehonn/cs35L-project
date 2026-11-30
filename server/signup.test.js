import { once } from 'node:events'
import { expect, test } from '@playwright/test'
import { createApp } from './app.js'

let server
let url

test.beforeEach(async () => {
  server = createApp().listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = `http://127.0.0.1:${server.address().port}/api/signup`
})

test.afterEach(async () => {
  const closed = once(server, 'close')
  server.close()
  await closed
})

const account = { email: 'josie@example.test', password: 'secret123', displayName: 'Josie Bruin', username: 'josieb' }

test.describe('POST /api/signup validation', () => {
  for (const username of [undefined, '', '   ', 'x'.repeat(31)]) {
    test(`rejects username ${JSON.stringify(username)}`, async ({ request }) => {
      const response = await request.post(url, { data: { ...account, username } })
      expect(response.status()).toBe(400)
      expect(await response.json()).toEqual({ error: 'Please enter a valid username.' })
    })
  }

  for (const displayName of [undefined, '', '   ', 'x'.repeat(81)]) {
    test(`rejects display name ${JSON.stringify(displayName)}`, async ({ request }) => {
      const response = await request.post(url, { data: { ...account, displayName } })
      expect(response.status()).toBe(400)
      expect(await response.json()).toEqual({ error: 'Please enter a display name.' })
    })
  }
})
