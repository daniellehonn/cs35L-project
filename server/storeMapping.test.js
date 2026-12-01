import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { toStoreRecord } from './storeMapping.js'

const readFixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'))

const places = readFixture('geoapify-places.json').features
const details = readFixture('geoapify-place-details.json').features
const findPlace = (name) => structuredClone(places.find((f) => f.properties.name === name))
const unnamedPlace = () => structuredClone(places.find((f) => !f.properties.name))
const withMedia = (feature, wikiAndMedia) => {
  feature.properties.wiki_and_media = wikiAndMedia
  return feature
}

test.describe('toStoreRecord', () => {
  test('maps a Places feature to a store row', () => {
    const feature = findPlace('Mush')
    expect(toStoreRecord(feature, { searchArea: 'Silver Lake' })).toEqual({
      placeId: feature.properties.place_id,
      name: 'Mush',
      categories: ['commercial', 'commercial.jewelry'],
      neighborhood: 'Silver Lake',
      addressLine1: 'Mush',
      addressLine2: '1617 Silver Lake Boulevard, Los Angeles, CA 90026, United States of America',
      street: 'Silver Lake Boulevard',
      housenumber: '1617',
      city: 'Los Angeles',
      state: 'California',
      postcode: '90026',
      lat: 34.0885187,
      lon: -118.2693034,
      openingHours: 'Mo-Su 11:00-18:00',
      phone: '+1-323-664-6874',
      email: 'info@mush.co',
      website: 'https://www.m-u-s-h.com/',
      brand: 'Dovetail;roost;bora;paddywax;sow eden;botanical rush;select CBD;Dayna Decker;zodax',
      description: null,
      clothes: null,
      imageUrl: null,
      rawDetails: feature.properties,
    })
  })

  test('maps a Place Details feature, including its image', () => {
    const feature = structuredClone(details.find((f) => f.properties.feature_type === 'details'))
    expect(toStoreRecord(feature, { searchArea: 'Silver Lake' })).toMatchObject({
      placeId: feature.properties.place_id,
      name: 'Maison Kitsune',
      categories: [
        'commercial',
        'commercial.clothing',
        'commercial.clothing.clothes',
        'commercial.clothing.women',
      ],
      neighborhood: 'Los Feliz',
      openingHours: 'Mo-Sa 11:00-18:00; Su 11:00-17:00',
      phone: '+1 323-284-8866',
      website: 'https://maisonkitsune.com/us',
      clothes: 'women',
      imageUrl: feature.properties.wiki_and_media.image,
    })
  })

  test('keeps only commercial categories', () => {
    const { categories } = toStoreRecord(findPlace('Mush'), { searchArea: 'Silver Lake' })
    expect(categories).not.toContain('building')
    expect(categories).not.toContain('building.commercial')
    expect(categories).not.toContain('internet_access')
  })

  test('uses the search area when the place has no suburb', () => {
    const record = toStoreRecord(findPlace('Madewell'), { searchArea: 'Silver Lake' })
    expect(record.neighborhood).toBe('Silver Lake')
  })

  test('sets missing optional fields to null', () => {
    const record = toStoreRecord(findPlace("Sunday's Best Vintage"), { searchArea: 'Echo Park' })
    expect(record).toMatchObject({
      email: null,
      brand: null,
      description: null,
      imageUrl: null,
      clothes: 'vintage',
      openingHours: '11:30-19:00',
    })
  })

  test('skips places without a name', () => {
    expect(toStoreRecord(unnamedPlace(), { searchArea: 'Koreatown' })).toBeNull()
  })

  test.describe('image URL', () => {
    test('uses an http(s) wiki_and_media.image', () => {
      const record = toStoreRecord(findPlace('Madewell'), { searchArea: 'Silver Lake' })
      expect(record.imageUrl).toMatch(/^https:\/\/external-content\.duckduckgo\.com\//)
    })

    test('builds a Wikimedia Commons URL from a File: title', () => {
      const feature = withMedia(findPlace('Mush'), { wikimedia_commons: 'File:Mush storefront.jpg' })
      expect(toStoreRecord(feature, { searchArea: 'Silver Lake' }).imageUrl).toBe(
        'https://commons.wikimedia.org/wiki/Special:FilePath/Mush_storefront.jpg',
      )
    })

    test('prefers image over wikimedia_commons', () => {
      const feature = withMedia(findPlace('Mush'), {
        image: 'https://example.com/mush.jpg',
        wikimedia_commons: 'File:Mush storefront.jpg',
      })
      expect(toStoreRecord(feature, { searchArea: 'Silver Lake' }).imageUrl).toBe(
        'https://example.com/mush.jpg',
      )
    })

    test('ignores image values that are not web links', () => {
      for (const image of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'not a url']) {
        const feature = withMedia(findPlace('Mush'), { image })
        expect(toStoreRecord(feature, { searchArea: 'Silver Lake' }).imageUrl).toBeNull()
      }
    })

    test('ignores wikimedia_commons values that are not files', () => {
      const feature = withMedia(findPlace('Mush'), { wikimedia_commons: 'Category:Silver Lake' })
      expect(toStoreRecord(feature, { searchArea: 'Silver Lake' }).imageUrl).toBeNull()
    })
  })
})
