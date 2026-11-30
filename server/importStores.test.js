import { expect, test } from '@playwright/test'
import { SEARCH_LIMIT } from './geoapify.js'
import { importStores } from './importStores.js'

const place = (id, props = {}) => ({
  type: 'Feature',
  properties: {
    place_id: id,
    name: `Store ${id}`,
    categories: ['commercial', 'commercial.clothing'],
    suburb: 'Echo Park',
    city: 'Los Angeles',
    lat: 34.07,
    lon: -118.25,
    ...props,
  },
})

const region = { name: 'Los Angeles', rect: [0, 0, 4, 4] }
const categories = ['commercial.clothing', 'commercial.jewelry']
const key = (category, rect) => `${category}|${rect.join(',')}`

function fakeClient({ results = {}, details = {}, failingDetails = [] } = {}) {
  const searches = []
  const detailRequests = []
  return {
    searches,
    detailRequests,
    async searchPlaces({ category, rect }) {
      searches.push(key(category, rect))
      return results[key(category, rect)] ?? []
    },
    async getPlaceDetails(placeId) {
      detailRequests.push(placeId)
      if (failingDetails.includes(placeId)) throw new Error('details failed')
      return details[placeId] ?? null
    },
  }
}

function fakeRepository() {
  return {
    saved: null,
    async replaceStores(records) { this.saved = records },
  }
}

const run = (client, repository = fakeRepository()) =>
  importStores({ client, repository, region, categories }).then((summary) => ({ summary, repository }))

test.describe('importStores', () => {
  test('searches every category across the region', async () => {
    const client = fakeClient({ results: { [key('commercial.clothing', region.rect)]: [place('a')] } })
    await run(client)

    expect(client.searches).toEqual([key('commercial.clothing', region.rect), key('commercial.jewelry', region.rect)])
  })

  test('splits a search into four smaller areas when it hits the result limit', async () => {
    const full = Array.from({ length: SEARCH_LIMIT }, (_, i) => place(`full-${i}`))
    const client = fakeClient({
      results: {
        [key('commercial.clothing', region.rect)]: full,
        [key('commercial.clothing', [2, 2, 4, 4])]: [place('full-0'), place('extra')],
      },
    })
    const { summary, repository } = await run(client)

    expect(client.searches).toEqual([
      key('commercial.clothing', [0, 0, 4, 4]),
      key('commercial.clothing', [0, 0, 2, 2]),
      key('commercial.clothing', [2, 0, 4, 2]),
      key('commercial.clothing', [0, 2, 2, 4]),
      key('commercial.clothing', [2, 2, 4, 4]),
      key('commercial.jewelry', [0, 0, 4, 4]),
    ])
    expect(summary.saved).toBe(SEARCH_LIMIT + 1)
    expect(repository.saved.at(-1).placeId).toBe('extra')
  })

  test('saves each place once even when several searches return it', async () => {
    const client = fakeClient({
      results: {
        [key('commercial.clothing', region.rect)]: [place('a'), place('b')],
        [key('commercial.jewelry', region.rect)]: [place('b'), place('c')],
      },
    })
    const { summary, repository } = await run(client)

    expect(summary.saved).toBe(3)
    expect(repository.saved.map((store) => store.placeId)).toEqual(['a', 'b', 'c'])
    expect(client.detailRequests.toSorted()).toEqual(['a', 'b', 'c'])
  })

  test('merges Place Details over the Places result', async () => {
    const client = fakeClient({
      results: { [key('commercial.clothing', region.rect)]: [place('a', { opening_hours: null })] },
      details: { a: { properties: { feature_type: 'details', place_id: 'a', opening_hours: 'Mo-Su 11:00-18:00', contact: { phone: '+1 213-555-0100' } } } },
    })
    const { repository } = await run(client)

    expect(repository.saved[0]).toMatchObject({
      placeId: 'a',
      name: 'Store a',
      openingHours: 'Mo-Su 11:00-18:00',
      phone: '+1 213-555-0100',
    })
  })

  test('keeps the Places data and counts the failure when Place Details fails', async () => {
    const client = fakeClient({
      results: { [key('commercial.clothing', region.rect)]: [place('a', { website: 'https://a.example' }), place('b')] },
      failingDetails: ['a'],
    })
    const { summary, repository } = await run(client)

    expect(repository.saved[0]).toMatchObject({ placeId: 'a', website: 'https://a.example' })
    expect(summary).toEqual({ saved: 2, detailsFailed: 1 })
  })

  test('skips unnamed places without requesting their details', async () => {
    const client = fakeClient({
      results: { [key('commercial.clothing', region.rect)]: [place('a'), place('nameless', { name: undefined })] },
    })
    const { repository } = await run(client)

    expect(repository.saved.map((store) => store.placeId)).toEqual(['a'])
    expect(client.detailRequests).toEqual(['a'])
  })

  test('uses the city, then the region, for places without a suburb', async () => {
    const client = fakeClient({
      results: {
        [key('commercial.clothing', region.rect)]: [
          place('a', { suburb: undefined, city: 'Pasadena' }),
          place('b', { suburb: undefined, city: undefined }),
        ],
      },
    })
    const { repository } = await run(client)

    expect(repository.saved.map((store) => store.neighborhood)).toEqual(['Pasadena', 'Los Angeles'])
  })

  test('keeps the existing stores when Geoapify returns nothing', async () => {
    const repository = fakeRepository()
    await expect(run(fakeClient(), repository)).rejects.toThrow('Geoapify returned no stores')
    expect(repository.saved).toBeNull()
  })
})
