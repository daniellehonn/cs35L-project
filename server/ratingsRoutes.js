import { Router } from 'express'
import { pool } from './db.js'
import { mysqlProfileRepository } from './profileDb.js'
import { readSessionToken } from './session.js'

// Returns the logged in user's id, or null if they aren't logged in.
async function getUserId(req) {
  const token = readSessionToken(req)
  if (!token) return null
  const session = await mysqlProfileRepository.findSession(token)
  if (!session || session.expiresAt < Date.now()) return null
  return session.userId
}

// Builds what the frontend expects: { average, count, myRating, canRate }
async function getRatingSummary(storeId, userId) {
  const [rows] = await pool.execute(
    'SELECT AVG(stars) AS average, COUNT(*) AS count FROM ratings WHERE store_id = ?',
    [storeId],
  )
  const count = Number(rows[0].count)
  let average = null
  if (count > 0) average = Number(rows[0].average)

  let myRating = null
  if (userId) {
    const [mine] = await pool.execute(
      'SELECT stars FROM ratings WHERE store_id = ? AND user_id = ?',
      [storeId, userId],
    )
    if (mine.length > 0) myRating = mine[0].stars
  }

  return { average: average, count: count, myRating: myRating, canRate: userId !== null }
}

export function createRatingsRouter() {
  const router = Router()

  // GET /api/stores/:storeId/rating
  router.get('/:storeId/rating', async (req, res) => {
    try {
      const storeId = Number(req.params.storeId)
      const userId = await getUserId(req)
      res.json(await getRatingSummary(storeId, userId))
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Unable to load ratings' })
    }
  })

  // PUT /api/stores/:storeId/rating with { stars: 1-5 }
  router.put('/:storeId/rating', async (req, res) => {
    try {
      const userId = await getUserId(req)
      if (!userId) {
        return res.status(401).json({ error: 'Please sign in to rate stores.' })
      }

      const stars = req.body?.stars
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' })
      }

      const storeId = Number(req.params.storeId)
      // If this user already rated this store, replace their old rating
      await pool.execute(
        `INSERT INTO ratings (user_id, store_id, stars) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE stars = VALUES(stars)`,
        [userId, storeId, stars],
      )
      res.json(await getRatingSummary(storeId, userId))
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Unable to save rating' })
    }
  })

  return router
}
