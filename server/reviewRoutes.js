// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "REVIEWS-API-GREEN-001"
// [GenAI Use] Prompt: 
// User: A web developer trying to implement a reviews API that allows users to view and add reviews for stores.
// Context: Create review routes: GET and POST /api/stores/:storeId/reviews. GET / lists a store's reviews. POST / adds the signed-in user's review. findStoreId validates :storeId. Make sure they return the right status codes for errors.
// [GenAI Use] Model & effort: "Claude Opus 5.5 (claude-opus-5-5). Reasoning effort: Unavailable"
// [GenAI Use] Context: "server/reviews.test.js, server/storeRoutes.js, server/profileRoutes.js, server/session.js, server/app.js"
// [GenAI Use] Changes made/location: "New file. createReviewRouter: GET / lists a store's reviews (404 unknown store, 500 on failure). POST / adds the signed-in user's review: 401 not signed in, 400 empty or over 2000 characters, 404 unknown store, 409 duplicate (ER_DUP_ENTRY), 500 on failure. findStoreId validates :storeId. The LLM provided the code as chunks and the user placed them."
// [GenAI Use] Reflection: Waiting for Reflection
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "REVIEWS-API-GREEN-001"
// [GenAI Use] Prompt: "Review routes: GET and POST /api/stores/:storeId/reviews."
// [GenAI Use] LLM Response Start
import { Router } from 'express'
import { readSessionToken } from './session.js'

const MAX_REVIEW_LENGTH = 2000

export function createReviewRouter({ reviewRepository, storeRepository, profileRepository }) {
  // mergeParams lets this router read :storeId from the path it is mounted on in app.js.
  const router = Router({ mergeParams: true })

  // Returns the store id if it is a positive whole number of a store that exists, otherwise null.
  async function findStoreId(req) {
    const id = /^[1-9]\d*$/.test(req.params.storeId) ? Number(req.params.storeId) : null
    return id && (await storeRepository.findStore(id)) ? id : null
  }

  router.get('/', async (req, res) => {
    try {
      const storeId = await findStoreId(req)
      if (!storeId) return res.status(404).json({ error: 'Store not found' })
      return res.json(await reviewRepository.listReviews(storeId))
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to load reviews' })
    }
  })

  router.post('/', async (req, res) => {
    try {
      // The author always comes from the session cookie, never from the request body.
      const token = readSessionToken(req)
      const session = token ? await profileRepository.findSession(token) : null
      if (!session || session.expiresAt <= Date.now()) {
        return res.status(401).json({ error: 'Please sign in to review this store.' })
      }

      const body = typeof req.body?.body === 'string' ? req.body.body.trim() : ''
      if (!body) return res.status(400).json({ error: 'Please write a review.' })
      // [...body] counts emoji as one character each, matching MySQL's VARCHAR(2000).
      if ([...body].length > MAX_REVIEW_LENGTH) {
        return res.status(400).json({ error: `Reviews must be ${MAX_REVIEW_LENGTH} characters or fewer.` })
      }

      const storeId = await findStoreId(req)
      if (!storeId) return res.status(404).json({ error: 'Store not found' })

      const review = await reviewRepository.addReview(storeId, session.userId, body)
      return res.status(201).json(review)
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'You have already reviewed this store.' })
      }
      console.error(err)
      return res.status(500).json({ error: 'Unable to save review' })
    }
  })

  return router
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: The createReviewRouter function creates an Express router for handling review-related routes. The router handles various error cases, returning appropriate HTTP status codes and error messages for issues such as missing or invalid store IDs, authentication errors, input validation failures, and database errors. Overall, the router provides a robust interface for managing reviews. 

