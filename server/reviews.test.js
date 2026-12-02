// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "REVIEWS-API-RED-001"
/* [GenAI Use] Prompt: "User: A software engineer is building a web app that allows users to view and add reviews for stores. The engineer wants to write tests for the reviews API using Playwright.
Context: A web app has a reviews API that allows users to view and add reviews for stores. The API endpoints are:
- GET /api/stores/:id/reviews: Returns a list of reviews for the store with the given ID.
- POST /api/stores/:id/reviews: Adds a new review for the store with the given ID. Requires authentication.
The API should return appropriate HTTP status codes and error messages for various scenarios, such as when a user is not signed in, when the review text is empty or too long, or when a user tries to add multiple reviews for the same store." */
// [GenAI Use] Model & effort: "Claude Opus 5.5 (claude-opus-5-5). Reasoning effort: Unavailable"
// [GenAI Use] Context: "server/app.js, server/storeRoutes.js, server/profileRoutes.js, server/session.js, server/stores.test.js, server/profile.test.js, src/components/ReviewCard.jsx, AGENTS.md"
// [GenAI Use] Changes made/location: "New Red route tests. GET /api/stores/:id/reviews: returns all reviews; 500 when they cannot be loaded. POST /api/stores/:id/reviews: 201 adds a review for the signed-in user; 401 when not signed in; 400 for empty or over-2000-character text; 409 for a second review of the same store; 500 when it cannot be saved. Uses an in-memory review repository and fake sessions/stores."

// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "REVIEWS-API-RED-001"
// [GenAI Use] Prompt: "Red Playwright tests for viewing and adding store reviews through the API."

// [GenAI Use] LLM Response Start
import { once } from 'node:events'
import { expect, test } from '@playwright/test'
import { createApp } from './app.js'

const mayaToken = 'a'.repeat(64) // user 1, has already reviewed store 1
const joeToken = 'b'.repeat(64) // user 2, has already reviewed store 1
const samToken = 'c'.repeat(64) // user 3, has not reviewed store 1

const mayaReview = { id: 1, author: 'maya_chen', body: 'Great denim selection.', createdAt: '2026-11-30T23:45:00.000Z' }
const joeReview = { id: 2, author: 'joe_bruin', body: 'Friendly staff.', createdAt: '2026-12-01T18:00:00.000Z' }
const samReview = { id: 3, author: 'sam_style', body: 'Love the vintage racks.', createdAt: '2026-12-01T20:00:00.000Z' }

// The repository returns dates as Date objects, like mysql2 does.
const fromDb = (review) => ({ ...review, createdAt: new Date(review.createdAt) })

function createTestRepository({ fail = false } = {}) {
  return {
    async listReviews() {
      if (fail) throw new Error('database down')
      return [joeReview, mayaReview].map(fromDb)
    },
    async addReview(storeId, userId, body) {
      if (fail) throw new Error('database down')
      if (storeId === 1 && userId === 1) throw Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' })
      return fromDb({ ...samReview, body })
    },
  }
}

const sessions = { [mayaToken]: 1, [samToken]: 3 }
let server
let url

async function start(reviewRepository) {
  server = createApp({
    reviewRepository,
    storeRepository: { async findStore(id) { return { id } } },
    profileRepository: {
      async findSession(token) {
        return sessions[token] ? { userId: sessions[token], expiresAt: new Date(Date.now() + 86_400_000) } : null
      },
    },
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = `http://127.0.0.1:${server.address().port}/api/stores/1/reviews`
}

test.afterEach(async () => {
  if (server?.listening) {
    const closed = once(server, 'close')
    server.close()
    await closed
  }
})

test.describe('GET /api/stores/:id/reviews', () => {
  test('returns all reviews', async ({ request }) => {
    await start(createTestRepository())
    const response = await request.get(url)
    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual([joeReview, mayaReview])
  })

  test('returns 500 when the reviews cannot be loaded', async ({ request }) => {
    await start(createTestRepository({ fail: true }))
    const response = await request.get(url)
    expect(response.status()).toBe(500)
    expect(await response.json()).toEqual({ error: 'Unable to load reviews' })
  })
})

test.describe('POST /api/stores/:id/reviews', () => {
  const post = (request, token, body) =>
    request.post(url, { headers: token ? { Cookie: `access_token=${token}` } : {}, data: { body } })

  test('adds a review for the signed-in user', async ({ request }) => {
    await start(createTestRepository())
    const response = await post(request, samToken, '  Love the vintage racks.  ')
    expect(response.status()).toBe(201)
    expect(await response.json()).toEqual(samReview)
  })

  test('returns 401 when not signed in', async ({ request }) => {
    await start(createTestRepository())
    const response = await post(request, undefined, 'Love the vintage racks.')
    expect(response.status()).toBe(401)
    expect(await response.json()).toEqual({ error: 'Please sign in to review this store.' })
  })

  test('returns 400 for an empty review', async ({ request }) => {
    await start(createTestRepository())
    const response = await post(request, samToken, '   ')
    expect(response.status()).toBe(400)
    expect(await response.json()).toEqual({ error: 'Please write a review.' })
  })

  test('returns 400 for a review over 2000 characters', async ({ request }) => {
    await start(createTestRepository())
    expect((await post(request, samToken, 'a'.repeat(2000))).status()).toBe(201)
    const response = await post(request, samToken, 'a'.repeat(2001))
    expect(response.status()).toBe(400)
    expect(await response.json()).toEqual({ error: 'Reviews must be 2000 characters or fewer.' })
  })

  test('returns 409 when the user has already reviewed the store', async ({ request }) => {
    await start(createTestRepository())
    const response = await post(request, mayaToken, 'Another review.')
    expect(response.status()).toBe(409)
    expect(await response.json()).toEqual({ error: 'You have already reviewed this store.' })
  })

  test('returns 500 when the review cannot be saved', async ({ request }) => {
    await start(createTestRepository({ fail: true }))
    const response = await post(request, samToken, 'Love the vintage racks.')
    expect(response.status()).toBe(500)
    expect(await response.json()).toEqual({ error: 'Unable to save review' })
  })
})
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: Looking at the code, it seems to be a set of Playwright tests for a reviews API. The tests cover both GET and POST endpoints for retrieving and adding reviews for stores. The tests check various scenarios, including successful retrieval and addition of reviews, as well as error cases such as unauthorized access, invalid input, and server errors. The use of an in-memory review repository and fake sessions allows for isolated testing without relying on a real database or authentication system. Overall, the tests are comprehensive and well-structured, ensuring that the reviews API behaves as expected under different conditions.
