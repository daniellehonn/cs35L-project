import { once } from 'node:events'
import { expect, test } from '@playwright/test'
import { createApp } from './app.js'

const storeRecord = (id, name) => ({
  id,
  placeId: `place-${id}`,
  name,
  categories: ['commercial', 'commercial.clothing'],
  neighborhood: 'Echo Park',
  addressLine1: name,
  addressLine2: 'Los Angeles, CA 90026, United States of America',
  street: 'West Sunset Boulevard',
  housenumber: String(1500 + id),
  city: 'Los Angeles',
  state: 'California',
  postcode: '90026',
  lat: 34.07 + id / 1000,
  lon: -118.25,
  openingHours: null,
  phone: null,
  email: null,
  website: null,
  brand: null,
  description: null,
  clothes: null,
  imageUrl: null,
})

const records = [storeRecord(1, 'Clare V'), storeRecord(2, 'Sleeper')]

function createTestRepository({ fail = false } = {}) {
  return {
    async listStores() {
      if (fail) throw new Error('database down')
      return records
    },
    async findStore(id) {
      if (fail) throw new Error('database down')
      return records.find((store) => store.id === id) ?? null
    },
  }
}

let server
let url

async function start(storeRepository) {
  server = createApp({ storeRepository }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = `http://127.0.0.1:${server.address().port}/api/stores`
}

test.afterEach(async () => {
  if (server?.listening) {
    const closed = once(server, 'close')
    server.close()
    await closed
  }
})

test.describe('GET /api/stores', () => {
  test('lists stores in the frontend shape', async ({ request }) => {
    await start(createTestRepository())
    const response = await request.get(url)
    expect(response.status()).toBe(200)
    const stores = await response.json()
    expect(stores.map((store) => store.name)).toEqual(['Clare V', 'Sleeper'])
    expect(stores[0]).toMatchObject({
      id: 1,
      categories: ['Clothing'],
      location: '1501 West Sunset Boulevard',
      coordinates: [34.071, -118.25],
    })
  })

  test('returns 500 when the stores cannot be loaded', async ({ request }) => {
    await start(createTestRepository({ fail: true }))
    const response = await request.get(url)
    expect(response.status()).toBe(500)
    expect(await response.json()).toEqual({ error: 'Unable to load stores' })
  })
})

test.describe('GET /api/stores/:id', () => {
  test('returns one store', async ({ request }) => {
    await start(createTestRepository())
    const response = await request.get(`${url}/2`)
    expect(response.status()).toBe(200)
    expect(await response.json()).toMatchObject({ id: 2, name: 'Sleeper' })
  })

  test('returns 404 for an unknown store', async ({ request }) => {
    await start(createTestRepository())
    const response = await request.get(`${url}/99`)
    expect(response.status()).toBe(404)
    expect(await response.json()).toEqual({ error: 'Store not found' })
  })

  test('returns 404 for an id that is not a positive whole number', async ({ request }) => {
    await start(createTestRepository())
    for (const id of ['abc', '0', '-1', '1.5']) {
      expect((await request.get(`${url}/${id}`)).status()).toBe(404)
    }
  })

  test('returns 500 when the store cannot be loaded', async ({ request }) => {
    await start(createTestRepository({ fail: true }))
    expect((await request.get(`${url}/1`)).status()).toBe(500)
  })
})
