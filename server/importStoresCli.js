import { pool } from './db.js'
import { createGeoapifyClient } from './geoapify.js'
import { importStores } from './importStores.js'
import { mysqlStoreRepository } from './storeDb.js'

try {
  const client = createGeoapifyClient({ apiKey: process.env.GEOAPIFY_API_KEY })
  const { saved, detailsFailed } = await importStores({
    client,
    repository: mysqlStoreRepository,
    onProgress: (done, total) => {
      if (done % 100 === 0 || done === total) console.log(`Place details: ${done}/${total}`)
    },
  })
  console.log(`Imported ${saved} stores${detailsFailed ? ` (${detailsFailed} without Place Details)` : ''}`)
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
