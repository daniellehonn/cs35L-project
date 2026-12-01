import { SEARCH_LIMIT } from './geoapify.js'
import { toStoreRecord } from './storeMapping.js'

export const LA_REGION = { name: 'Los Angeles', rect: [-118.67, 33.7, -117.98, 34.34] }

export const STORE_CATEGORIES = [
  'commercial.clothing',
  'commercial.jewelry',
  'commercial.second_hand',
  'commercial.bag',
]

const DETAILS_CONCURRENCY = 4
const MAX_SPLIT_DEPTH = 6

const quarters = ([west, south, east, north]) => {
  const midLon = (west + east) / 2
  const midLat = (south + north) / 2
  return [
    [west, south, midLon, midLat],
    [midLon, south, east, midLat],
    [west, midLat, midLon, north],
    [midLon, midLat, east, north],
  ]
}

async function searchArea(client, category, rect, places, depth = 0) {
  const results = await client.searchPlaces({ category, rect })
  for (const place of results) {
    const { place_id: placeId, name } = place.properties
    if (name && !places.has(placeId)) places.set(placeId, place)
  }
  if (results.length >= SEARCH_LIMIT && depth < MAX_SPLIT_DEPTH) {
    for (const quarter of quarters(rect)) await searchArea(client, category, quarter, places, depth + 1)
  }
}

async function mapConcurrently(items, limit, fn) {
  const results = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await fn(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

export async function importStores({
  client,
  repository,
  region = LA_REGION,
  categories = STORE_CATEGORIES,
  onProgress = () => {},
}) {
  const places = new Map()
  for (const category of categories) await searchArea(client, category, region.rect, places)

  let detailsFailed = 0
  let done = 0
  const records = await mapConcurrently([...places.values()], DETAILS_CONCURRENCY, async (place) => {
    const details = await client.getPlaceDetails(place.properties.place_id).catch(() => {
      detailsFailed++
      return null
    })
    onProgress(++done, places.size)
    const properties = { ...place.properties, ...details?.properties }
    return toStoreRecord({ properties }, { searchArea: properties.city ?? region.name })
  })

  const stores = records.filter(Boolean)
  if (stores.length === 0) throw new Error('Geoapify returned no stores, so the existing stores were kept')
  await repository.replaceStores(stores)
  return { saved: stores.length, detailsFailed }
}
