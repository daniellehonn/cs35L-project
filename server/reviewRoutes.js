// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
// [GenAI Use] Prompt (first message):
// Read AGENTS.md. Follow test driven generation practices
//
// Goal: Add friends, followers, social feed, user search bar features
//
// we will do this on on branch called something along the lines of feature: user-to-user interactions
//
// Some User stories to start:
//
// As a influencer, I want to have people to follow me, so that they can see my reviews in a social feed.
//
// As a review reading shopper, I want to be able to click on a profile from a review if it is public, so that I can see the users profile and reviews
//
// As a friends-only user, I want when people follow me I have to follow them back, so that only friends (2 users following each other) can see my reviews. (otherwise reviews posted by friends-only accounts are Anonymous User.
//
// create more user stories applicable. we can refine them together.
//
// create good acceptance criteria.
//
// only technical details I want are to use searching the MySQL database in some way/shape to be included in this feature.
//
// Ensure your frontend, backend, & tests match the style of existing features in the repository.
//
// [GenAI Use] Prompt (follow-up):
// partial is fine. Imagine similar to Instagram. User, pfp, and bio public all other details are friends only
//
// Make 2 feeds. Discover which will show latest reviews & following which will show following reviews
//
// [GenAI Use] Follow-up to the follow-up: "Green slice next"
// [GenAI Use] Follow-up to the follow-up to the follow-up: "final part refactor"
// [GenAI Use] Model switch: "GPT-6.2 Sol (Codex) to GPT-6.2 Astra (Codex)"
// [GenAI Use] Prompt: "anything else that could be refactored for this feature branch before i merge to main?"
// [GenAI Use] Selected text:
// The one thing I’d add before merging is a privacy assertion. The MySQL test creates a Friends-only user with a blank
// display name. Give that user a distinctive display name, then verify that searching by username returns the account
// with displayName: null and searching by the private display name returns no match. The SQL already implements both
// rules, but the current test would still pass if either rule broke. full-stack.spec.js · peopleDb.js
//
// Two optional refactors stood out:
// - Shared search field. Home, Store Directory, and People repeat the same label, icon, and input markup. This is the
// smallest cleanup I’d consider now. Each page can pass its own label, placeholder, value, and change handler.
// - Shared session lookup. People, Profile, and Reviews each read the cookie, look up the session, and check its
// expiration. I’d extract that logic into server/session.js when you add the follow endpoint. Each route can keep its
// own sign-in message.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "server/session.js, server/profileDb.js, server/reviews.test.js"
// [GenAI Use] Changes made/location: "The review creation route uses findActiveSession to identify the signed-in author."
// [GenAI Use] Reflection: Same idea here. Reviews gets the author from the session and lets the shared helper check if it's still valid.
// [GenAI Use] Documentation -------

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
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
// [GenAI Use] Prompt: "Import the shared active session lookup for Reviews."
// [GenAI Use] LLM Response Start
import { findActiveSession } from './session.js'
// [GenAI Use] LLM Response End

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
      // [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
      // [GenAI Use] Prompt: "Use the shared lookup to identify the author of a review."
      // [GenAI Use] LLM Response Start
      const session = await findActiveSession(req, profileRepository)
      if (!session) {
        return res.status(401).json({ error: 'Please sign in to review this store.' })
      }
      // [GenAI Use] LLM Response End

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

