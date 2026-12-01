import { Router } from 'express'
import { toStoreResponse } from './storeResponse.js'

export function createStoreRouter(storeRepository) {
  const router = Router()

  router.get('/', async (req, res) => {
    try {
      const stores = await storeRepository.listStores()
      return res.json(stores.map(toStoreResponse))
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to load stores' })
    }
  })

  router.get('/:id', async (req, res) => {
    try {
      const id = /^[1-9]\d*$/.test(req.params.id) ? Number(req.params.id) : null
      const store = id && await storeRepository.findStore(id)
      if (!store) return res.status(404).json({ error: 'Store not found' })
      return res.json(toStoreResponse(store))
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to load store' })
    }
  })

  return router
}
