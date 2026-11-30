export const SWATCHES = ['denim', 'clay', 'brass', 'plum', 'sage']

const CATEGORY_LABELS = {
  'commercial.clothing': ['Clothing'],
  'commercial.clothing.accessories': ['Accessories'],
  'commercial.clothing.shoes': ['Shoes'],
  'commercial.jewelry': ['Accessories', 'Jewelry'],
  'commercial.bag': ['Accessories'],
  'commercial.second_hand': ['Vintage'],
}

const STYLE_SUBCATEGORIES = ['women', 'men', 'kids', 'sport', 'underwear']

const titleCase = (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
const unique = (values) => [...new Set(values)]

const categoryLabels = (categories) => unique(categories.flatMap((key) => CATEGORY_LABELS[key] ?? []))

const styles = (categories, clothes) => unique([
  ...categories
    .map((key) => key.replace('commercial.clothing.', ''))
    .filter((key) => STYLE_SUBCATEGORIES.includes(key)),
  ...(clothes ?? '').split(';').map((value) => value.trim()).filter(Boolean),
].map(titleCase))

const monogram = (name) =>
  name.split(/\s+/)
    .map((word) => word.match(/[\p{L}\p{N}]/u)?.[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?'

const swatch = (name) => SWATCHES[[...name].reduce((sum, char) => sum + char.codePointAt(0), 0) % SWATCHES.length]

const location = ({ housenumber, street, addressLine2 }) =>
  housenumber && street ? `${housenumber} ${street}` : street ?? addressLine2 ?? ''

export function toStoreResponse(record) {
  return {
    id: record.id,
    name: record.name,
    categories: categoryLabels(record.categories),
    neighborhood: record.neighborhood,
    location: location(record),
    coordinates: [record.lat, record.lon],
    hours: record.openingHours,
    phone: record.phone,
    email: record.email,
    website: record.website,
    description: record.description,
    styles: styles(record.categories, record.clothes),
    monogram: monogram(record.name),
    swatch: swatch(record.name),
    image: record.imageUrl,
  }
}
