const BASE_URL = 'https://api.geoapify.com/v2'
const MAX_ATTEMPTS = 3
export const SEARCH_LIMIT = 500

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function createGeoapifyClient({ apiKey, fetch: fetchFn = fetch, sleep = wait }) {
  if (!apiKey) throw new Error('GEOAPIFY_API_KEY is not set')

  async function get(path, params) {
    const url = new URL(`${BASE_URL}/${path}`)
    url.search = new URLSearchParams({ ...params, apiKey })
    for (let attempt = 1; ; attempt++) {
      const response = await fetchFn(url)
      if (response.ok) return response.json()
      if (response.status !== 429 || attempt === MAX_ATTEMPTS) {
        throw new Error(`Geoapify ${path} request failed with status ${response.status}`)
      }
      await sleep(1000 * attempt)
    }
  }

  return {
    async searchPlaces({ category, rect }) {
      const { features } = await get('places', {
        categories: category,
        filter: `rect:${rect.join(',')}`,
        limit: SEARCH_LIMIT,
      })
      return features
    },

    async getPlaceDetails(placeId) {
      const { features } = await get('place-details', { id: placeId })
      return features.find((feature) => feature.properties.feature_type === 'details') ?? null
    },
  }
}
