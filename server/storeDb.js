import { pool } from './db.js'

const COLUMNS = {
  placeId: 'place_id',
  name: 'name',
  categories: 'categories',
  neighborhood: 'neighborhood',
  addressLine1: 'address_line1',
  addressLine2: 'address_line2',
  street: 'street',
  housenumber: 'housenumber',
  city: 'city',
  state: 'state',
  postcode: 'postcode',
  lat: 'lat',
  lon: 'lon',
  openingHours: 'opening_hours',
  phone: 'phone',
  email: 'email',
  website: 'website',
  brand: 'brand',
  description: 'description',
  clothes: 'clothes',
  imageUrl: 'image_url',
}
const JSON_FIELDS = ['categories', 'rawDetails']
const WRITE_COLUMNS = { ...COLUMNS, rawDetails: 'raw_details' }

const SELECT_STORES = `SELECT id, ${Object.entries(COLUMNS)
  .map(([field, column]) => `${column} AS ${field}`)
  .join(', ')} FROM stores`

const writeColumns = Object.values(WRITE_COLUMNS)
const UPSERT_STORE = `INSERT INTO stores (${writeColumns.join(', ')})
  VALUES (${writeColumns.map(() => '?').join(', ')}) AS incoming
  ON DUPLICATE KEY UPDATE ${writeColumns
    .filter((column) => column !== 'place_id')
    .map((column) => `${column} = incoming.${column}`)
    .join(', ')}, fetched_at = CURRENT_TIMESTAMP`

const toValues = (record) =>
  Object.keys(WRITE_COLUMNS).map((field) =>
    JSON_FIELDS.includes(field) ? JSON.stringify(record[field]) : record[field])

const fromRow = (row) => ({ ...row, lat: Number(row.lat), lon: Number(row.lon) })

export const mysqlStoreRepository = {
  async listStores() {
    const [rows] = await pool.query(`${SELECT_STORES} ORDER BY name, id`)
    return rows.map(fromRow)
  },

  async findStore(id) {
    const [rows] = await pool.execute(`${SELECT_STORES} WHERE id = ?`, [id])
    return rows[0] ? fromRow(rows[0]) : null
  },

  async replaceStores(records) {
    const connection = await pool.getConnection()
    try {
      await connection.beginTransaction()
      for (const record of records) {
        await connection.execute(UPSERT_STORE, toValues(record))
      }
      await connection.query('DELETE FROM stores WHERE place_id NOT IN (?)', [records.map((r) => r.placeId)])
      await connection.commit()
    } catch (err) {
      await connection.rollback()
      throw err
    } finally {
      connection.release()
    }
  },
}
