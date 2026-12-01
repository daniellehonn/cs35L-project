import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { pool } from './db.js'
import { mysqlStoreRepository } from './storeDb.js'

const testDatabase = 'cs35l_profile_test'

const storeRecord = (placeId, overrides = {}) => ({
  placeId,
  name: `Store ${placeId}`,
  categories: ['commercial', 'commercial.clothing'],
  neighborhood: 'Echo Park',
  addressLine1: `Store ${placeId}`,
  addressLine2: 'Los Angeles, CA 90026, United States of America',
  street: 'West Sunset Boulevard',
  housenumber: '1557',
  city: 'Los Angeles',
  state: 'California',
  postcode: '90026',
  lat: 34.076712,
  lon: -118.256814,
  openingHours: 'Mo-Su 11:00-18:00',
  phone: '+1 213-555-0100',
  email: null,
  website: 'https://store.example',
  brand: null,
  description: null,
  clothes: 'vintage',
  imageUrl: null,
  rawDetails: { place_id: placeId },
  ...overrides,
})

const savedFields = Object.keys(storeRecord('x')).filter((key) => key !== 'rawDetails')
const pick = (record) => Object.fromEntries(savedFields.map((key) => [key, record[key]]))

test.describe('mysqlStoreRepository', { tag: '@mysql' }, () => {
  test.beforeAll(async () => {
    if (process.env.MYSQL_DATABASE !== testDatabase) {
      throw new Error(`Set MYSQL_DATABASE=${testDatabase} to run the MySQL store tests.`)
    }
    const [[row]] = await pool.query('SELECT DATABASE() AS dbName')
    expect(row.dbName).toBe(testDatabase)

    const schema = await readFile(new URL('./tables.sql', import.meta.url), 'utf8')
    for (const statement of schema.split(';')) {
      if (statement.trim()) await pool.query(statement)
    }
  })

  test.beforeEach(async () => {
    await pool.query('DELETE FROM stores')
  })

  test.afterAll(async () => {
    await pool.query('DELETE FROM stores')
  })

  test('saves stores and lists them by name', async () => {
    await mysqlStoreRepository.replaceStores([storeRecord('b'), storeRecord('a')])
    const stores = await mysqlStoreRepository.listStores()

    expect(stores.map((store) => store.placeId)).toEqual(['a', 'b'])
    expect(pick(stores[0])).toEqual(pick(storeRecord('a')))
    expect(Number.isInteger(stores[0].id)).toBe(true)
  })

  test('finds a store by id', async () => {
    await mysqlStoreRepository.replaceStores([storeRecord('a')])
    const [{ id }] = await mysqlStoreRepository.listStores()

    expect(pick(await mysqlStoreRepository.findStore(id))).toEqual(pick(storeRecord('a')))
    expect(await mysqlStoreRepository.findStore(id + 1000)).toBeNull()
  })

  test('updates existing stores in place and keeps their ids', async () => {
    await mysqlStoreRepository.replaceStores([storeRecord('a')])
    const [before] = await mysqlStoreRepository.listStores()

    await mysqlStoreRepository.replaceStores([storeRecord('a', { name: 'Renamed', imageUrl: 'https://img.example/a.jpg' })])
    const [after] = await mysqlStoreRepository.listStores()

    expect(after.id).toBe(before.id)
    expect(after).toMatchObject({ name: 'Renamed', imageUrl: 'https://img.example/a.jpg' })
  })

  test('removes stores missing from the new import', async () => {
    await mysqlStoreRepository.replaceStores([storeRecord('a'), storeRecord('b')])
    await mysqlStoreRepository.replaceStores([storeRecord('b'), storeRecord('c')])

    const stores = await mysqlStoreRepository.listStores()
    expect(stores.map((store) => store.placeId)).toEqual(['b', 'c'])
  })

  test('stores the raw Geoapify properties', async () => {
    await mysqlStoreRepository.replaceStores([storeRecord('a', { rawDetails: { place_id: 'a', quarter: 'Silver Lake' } })])
    const [[row]] = await pool.query('SELECT raw_details AS rawDetails FROM stores')
    expect(row.rawDetails).toEqual({ place_id: 'a', quarter: 'Silver Lake' })
  })

  test('rolls back the whole import when one store fails', async () => {
    await mysqlStoreRepository.replaceStores([storeRecord('a')])

    await expect(
      mysqlStoreRepository.replaceStores([storeRecord('b'), storeRecord('c', { name: null })]),
    ).rejects.toThrow()

    const stores = await mysqlStoreRepository.listStores()
    expect(stores.map((store) => store.placeId)).toEqual(['a'])
  })
})
