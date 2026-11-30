import { expect, test } from '@playwright/test'
import { SEARCH_LIMIT, createGeoapifyClient } from './geoapify.js'

const feature = (id) => ({ type: 'Feature', properties: { place_id: id, name: `Store ${id}` } })

function fakeFetch(responses) {
  const calls = []
  const fetch = async (url) => {
    calls.push(new URL(url))
    const next = responses.shift()
    return { ok: next.status === undefined, status: next.status ?? 200, json: async () => next.body }
  }
  return { fetch, calls }
}

test.describe('createGeoapifyClient', () => {
  test('requires an API key', () => {
    expect(() => createGeoapifyClient({ apiKey: '' })).toThrow('GEOAPIFY_API_KEY is not set')
  })

  test('searches one category inside a rectangle', async () => {
    const { fetch, calls } = fakeFetch([{ body: { features: [feature('a')] } }])
    const client = createGeoapifyClient({ apiKey: 'test-key', fetch })
    const places = await client.searchPlaces({ category: 'commercial.clothing', rect: [-118.67, 33.7, -117.98, 34.34] })

    expect(places).toEqual([feature('a')])
    expect(calls[0].origin + calls[0].pathname).toBe('https://api.geoapify.com/v2/places')
    expect(Object.fromEntries(calls[0].searchParams)).toEqual({
      categories: 'commercial.clothing',
      filter: 'rect:-118.67,33.7,-117.98,34.34',
      limit: String(SEARCH_LIMIT),
      apiKey: 'test-key',
    })
  })

  test('retries a rate-limited request after waiting', async () => {
    const waits = []
    const { fetch, calls } = fakeFetch([{ status: 429, body: {} }, { body: { features: [feature('a')] } }])
    const client = createGeoapifyClient({ apiKey: 'test-key', fetch, sleep: async (ms) => { waits.push(ms) } })

    expect(await client.searchPlaces({ category: 'commercial.bag', rect: [0, 0, 1, 1] })).toEqual([feature('a')])
    expect(calls).toHaveLength(2)
    expect(waits).toEqual([1000])
  })

  test('gives up after three rate-limited attempts', async () => {
    const { fetch, calls } = fakeFetch([{ status: 429, body: {} }, { status: 429, body: {} }, { status: 429, body: {} }])
    const client = createGeoapifyClient({ apiKey: 'test-key', fetch, sleep: async () => {} })

    await expect(client.getPlaceDetails('a')).rejects.toThrow('Geoapify place-details request failed with status 429')
    expect(calls).toHaveLength(3)
  })

  test('returns the details feature for a place', async () => {
    const details = { type: 'Feature', properties: { feature_type: 'details', place_id: 'a' } }
    const building = { type: 'Feature', properties: { feature_type: 'building' } }
    const { fetch, calls } = fakeFetch([{ body: { features: [building, details] } }])
    const client = createGeoapifyClient({ apiKey: 'test-key', fetch })

    expect(await client.getPlaceDetails('a')).toEqual(details)
    expect(calls[0].pathname).toBe('/v2/place-details')
    expect(calls[0].searchParams.get('id')).toBe('a')
  })

  test('returns null when a place has no details feature', async () => {
    const { fetch } = fakeFetch([{ body: { features: [] } }])
    const client = createGeoapifyClient({ apiKey: 'test-key', fetch })
    expect(await client.getPlaceDetails('a')).toBeNull()
  })

  test('throws without exposing the API key when Geoapify fails', async () => {
    const { fetch } = fakeFetch([{ status: 401, body: { message: 'Invalid apiKey' } }])
    const client = createGeoapifyClient({ apiKey: 'secret-key', fetch })
    const error = await client.searchPlaces({ category: 'commercial.clothing', rect: [0, 0, 1, 1] }).catch((e) => e)

    expect(error.message).toBe('Geoapify places request failed with status 401')
    expect(error.message).not.toContain('secret-key')
  })
})
