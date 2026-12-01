import { expect, test } from '@playwright/test'
import { SWATCHES, toStoreResponse } from './storeResponse.js'

const record = (overrides = {}) => ({
  id: 7,
  placeId: 'abc',
  name: 'Madewell',
  categories: ['commercial', 'commercial.clothing', 'commercial.clothing.clothes', 'commercial.clothing.men', 'commercial.clothing.women'],
  neighborhood: 'Silver Lake',
  addressLine1: 'Madewell',
  addressLine2: '3906 West Sunset Boulevard, Los Angeles, CA 90029, United States of America',
  street: 'West Sunset Boulevard',
  housenumber: '3906',
  city: 'Los Angeles',
  state: 'California',
  postcode: '90029',
  lat: 34.0917385,
  lon: -118.279955,
  openingHours: 'Mo-Sa 11:00-19:00; Su 10:00-18:00',
  phone: '+1 213-567-3789',
  email: null,
  website: 'https://stores.madewell.com/',
  brand: 'Madewell',
  description: null,
  clothes: 'men;women',
  imageUrl: 'https://example.com/madewell.jpg',
  ...overrides,
})

test.describe('toStoreResponse', () => {
  test('returns the store shape the frontend uses', () => {
    const response = toStoreResponse(record())
    expect(response).toEqual({
      id: 7,
      name: 'Madewell',
      categories: ['Clothing'],
      neighborhood: 'Silver Lake',
      location: '3906 West Sunset Boulevard',
      coordinates: [34.0917385, -118.279955],
      hours: 'Mo-Sa 11:00-19:00; Su 10:00-18:00',
      phone: '+1 213-567-3789',
      email: null,
      website: 'https://stores.madewell.com/',
      description: null,
      styles: ['Men', 'Women'],
      monogram: 'M',
      swatch: response.swatch,
      image: 'https://example.com/madewell.jpg',
    })
    expect(SWATCHES).toContain(response.swatch)
  })

  test('labels Geoapify categories', () => {
    const labels = (categories) => toStoreResponse(record({ categories, clothes: null })).categories
    expect(labels(['commercial', 'commercial.jewelry'])).toEqual(['Accessories', 'Jewelry'])
    expect(labels(['commercial', 'commercial.second_hand'])).toEqual(['Vintage'])
    expect(labels(['commercial', 'commercial.clothing', 'commercial.clothing.shoes'])).toEqual(['Clothing', 'Shoes'])
    expect(labels(['commercial', 'commercial.clothing', 'commercial.clothing.accessories'])).toEqual(['Clothing', 'Accessories'])
    expect(labels(['commercial', 'commercial.bag'])).toEqual(['Accessories'])
  })

  test('builds styles from clothing subcategories and the clothes tag without duplicates', () => {
    const styles = (categories, clothes) => toStoreResponse(record({ categories, clothes })).styles
    expect(styles(['commercial.clothing', 'commercial.clothing.women'], 'women;vintage')).toEqual(['Women', 'Vintage'])
    expect(styles(['commercial.clothing.kids'], null)).toEqual(['Kids'])
    expect(styles(['commercial.jewelry'], null)).toEqual([])
  })

  test('makes a monogram from the first letters of the first two words', () => {
    const monogram = (name) => toStoreResponse(record({ name })).monogram
    expect(monogram("A's American Vintage")).toBe('AA')
    expect(monogram('Save Khaki United | Silver Lake')).toBe('SK')
    expect(monogram('mush')).toBe('M')
  })

  test('picks the same swatch for the same name', () => {
    const swatch = (name) => toStoreResponse(record({ name })).swatch
    expect(swatch('Clare V')).toBe(swatch('Clare V'))
    for (const name of ['Clare V', 'Mush', 'Sleeper', 'Undefeated', 'Clover']) {
      expect(SWATCHES).toContain(swatch(name))
    }
  })

  test('falls back to the street or second address line for location', () => {
    expect(toStoreResponse(record({ housenumber: null })).location).toBe('West Sunset Boulevard')
    expect(toStoreResponse(record({ housenumber: null, street: null })).location).toBe(
      '3906 West Sunset Boulevard, Los Angeles, CA 90029, United States of America',
    )
  })

  test('keeps missing optional fields as null', () => {
    const response = toStoreResponse(record({ openingHours: null, phone: null, website: null, imageUrl: null }))
    expect(response).toMatchObject({ hours: null, phone: null, website: null, image: null })
  })
})
