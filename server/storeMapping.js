const COMMONS_FILE_PATH = 'https://commons.wikimedia.org/wiki/Special:FilePath/'

const webUrl = (value) => {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

const commonsUrl = (title) => {
  const match = /^File:(.+)$/.exec(title ?? '')
  return match ? COMMONS_FILE_PATH + encodeURIComponent(match[1].replaceAll(' ', '_')) : null
}

const isCommercialCategory = (category) =>
  category === 'commercial' || category.startsWith('commercial.')

const imageUrl = (media = {}) =>
  (media.image && webUrl(media.image)) || commonsUrl(media.wikimedia_commons)

export function toStoreRecord(feature, { searchArea }) {
  const { properties } = feature
  if (!properties.name) return null

  return {
    placeId: properties.place_id,
    name: properties.name,
    categories: properties.categories.filter(isCommercialCategory),
    neighborhood: properties.suburb ?? searchArea,
    addressLine1: properties.address_line1 ?? null,
    addressLine2: properties.address_line2 ?? null,
    street: properties.street ?? null,
    housenumber: properties.housenumber ?? null,
    city: properties.city ?? null,
    state: properties.state ?? null,
    postcode: properties.postcode ?? null,
    lat: properties.lat,
    lon: properties.lon,
    openingHours: properties.opening_hours ?? null,
    phone: properties.contact?.phone ?? null,
    email: properties.contact?.email ?? null,
    website: properties.website ?? null,
    brand: properties.brand ?? null,
    description: properties.description ?? null,
    clothes: properties.commercial?.clothes ?? null,
    imageUrl: imageUrl(properties.wiki_and_media),
    rawDetails: properties,
  }
}
