// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "RATINGS-TESTS-001"
// [GenAI Use] Prompt: "im on front end so i need to work on the ratings table can you help me iwth that please" (scope chosen: frontend only, tests first). Follow-up: "make sure the code is redable and human like of someone of my coding level please"
// [GenAI Use] Model & effort: "Claude Opus 5.5. Reasoning effort: Unavailable."
// [GenAI Use] Context: "CS 35L Project Plan (User Story 2, Milestone 2), AGENTS.md, tests/profile.spec.js, src/pages/StoreDetails.jsx, src/api/profile.js, server/profileRoutes.js."
// [GenAI Use] Changes made/location: "New file (TDD red step). The fake ratings API (fakeRatingApi) and the 7 Playwright tests: average and count, no ratings yet, submitting a rating, keeping it after a refresh, updating without a duplicate, logged out sign-in prompt, and the save error. Rewritten in a simpler style after the follow-up prompt."
// [GenAI Use] Reflection: Waiting for Reflection
// [GenAI Use] Documentation -------

// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "RATINGS-TESTS-002"
// [GenAI Use] Prompt: "yea help me with building the reviews with readable code and make sure to have tests for it" (the ratings branch had to be merged with main first, and these tests needed updating after the store page started loading stores from the API)
// [GenAI Use] Model & effort: "Claude Opus 5.5. Reasoning effort: Unavailable."
// [GenAI Use] Context: "tests/ratings.spec.js, tests/store-details.spec.js, tests/fixtures/stores.js, src/pages/StoreDetails.jsx, src/api/stores.js."
// [GenAI Use] Changes made/location: "Test setup: separate Vite cacheDir in beforeAll. Fake store object (store) and the GET /api/stores/1 route inside fakeRatingApi, so the store page has a store to show. No test expectations were changed."
// [GenAI Use] Reflection: Waiting for Reflection
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "RATINGS-TESTS-001"
// [GenAI Use] Prompt: "Write the ratings tests first (red step), in a simple readable style."
// [GenAI Use] LLM Response Start

import { expect, test } from '@playwright/test'
import { createServer } from 'vite'

// The backend isn't done yet, so these tests fake the ratings API.
// What the backend should return:
//   GET /api/stores/:id/rating  ->  { average, count, myRating, canRate }
//     average is null and count is 0 if nobody has rated the store
//     myRating is null if the user hasn't rated it
//     canRate is false if the user isn't logged in
//   PUT /api/stores/:id/rating with { stars: 1-5 }  ->  same thing as GET
//     if the user already rated the store, replace their old rating (no duplicates)

let vite

test.beforeAll(async () => {
  vite = await createServer({
    // [GenAI Use] Prompt ID: "RATINGS-TESTS-002"
    // [GenAI Use] Prompt: "Update the ratings tests after the store page started loading stores from the API."
    // [GenAI Use] LLM Response Start
    cacheDir: 'node_modules/.vite-playwright-ratings',
    // [GenAI Use] LLM Response End
    server: { host: '127.0.0.1', port: 0 },
  })
  await vite.listen()
})

test.afterAll(async () => {
  await vite?.close()
})

function storePage(id) {
  return new URL('/stores/' + id, vite.resolvedUrls.local[0]).href
}

// [GenAI Use] Prompt ID: "RATINGS-TESTS-002"
// [GenAI Use] Prompt: "Update the ratings tests after the store page started loading stores from the API."
// [GenAI Use] LLM Response Start
// A fake store so the store page has something to show.
const store = {
  id: 1,
  name: 'Threadline Apparel',
  neighborhood: 'Westwood',
  location: '1000 Westwood Blvd',
  hours: '10am - 9pm',
  categories: ['Clothing'],
  styles: [],
}
// [GenAI Use] LLM Response End

// Fake backend for store 1.
// otherRatings = ratings from other users, myRating = the logged in user's rating.
async function fakeRatingApi(page, otherRatings, myRating, loggedIn = true) {
  const saved = { myRating: myRating, puts: [] }

  // [GenAI Use] Prompt ID: "RATINGS-TESTS-002"
  // [GenAI Use] Prompt: "Update the ratings tests after the store page started loading stores from the API."
  // [GenAI Use] LLM Response Start
  await page.route('**/api/stores/1', (route) => route.fulfill({ json: store }))
  // [GenAI Use] LLM Response End

  await page.route('**/api/stores/1/rating', async (route) => {
    const request = route.request()

    if (request.method() === 'PUT') {
      if (!loggedIn) {
        return route.fulfill({ status: 401, json: { error: 'Please sign in to rate stores.' } })
      }
      const stars = request.postDataJSON().stars
      saved.puts.push(stars)
      saved.myRating = stars
    }

    let allRatings = otherRatings
    if (saved.myRating !== null) {
      allRatings = [...otherRatings, saved.myRating]
    }

    let average = null
    if (allRatings.length > 0) {
      let total = 0
      for (const r of allRatings) total += r
      average = total / allRatings.length
    }

    return route.fulfill({
      json: {
        average: average,
        count: allRatings.length,
        myRating: saved.myRating,
        canRate: loggedIn,
      },
    })
  })

  return saved
}

test('shows the average rating and how many ratings there are', async ({ page }) => {
  await fakeRatingApi(page, [5, 4, 4], null)
  await page.goto(storePage(1))

  const ratings = page.getByRole('region', { name: 'Ratings' })
  await expect(ratings.getByText('4.3 out of 5')).toBeVisible()
  await expect(ratings.getByText('3 ratings')).toBeVisible()
})

test('says no ratings yet when nobody has rated the store', async ({ page }) => {
  await fakeRatingApi(page, [], null)
  await page.goto(storePage(1))

  const ratings = page.getByRole('region', { name: 'Ratings' })
  await expect(ratings.getByText('No ratings yet')).toBeVisible()
})

test('user can rate a store and the average updates', async ({ page }) => {
  const api = await fakeRatingApi(page, [2], null)
  await page.goto(storePage(1))
  const ratings = page.getByRole('region', { name: 'Ratings' })

  // can't submit until you pick stars
  const submitButton = ratings.getByRole('button', { name: 'Submit rating' })
  await expect(submitButton).toBeDisabled()

  await ratings.getByRole('radio', { name: '4 stars' }).check()
  await submitButton.click()

  expect(api.puts).toEqual([4])
  await expect(ratings.getByText('Your rating: 4 out of 5')).toBeVisible()
  await expect(ratings.getByText('3.0 out of 5')).toBeVisible()
  await expect(ratings.getByText('2 ratings')).toBeVisible()
})

test('user still sees their rating after refreshing', async ({ page }) => {
  await fakeRatingApi(page, [5], 3)
  await page.goto(storePage(1))
  const ratings = page.getByRole('region', { name: 'Ratings' })

  await expect(ratings.getByText('Your rating: 3 out of 5')).toBeVisible()
  await expect(ratings.getByRole('radio', { name: '3 stars' })).toBeChecked()

  await page.reload()
  await expect(ratings.getByText('Your rating: 3 out of 5')).toBeVisible()
})

test('updating a rating replaces the old one', async ({ page }) => {
  const api = await fakeRatingApi(page, [5], 3)
  await page.goto(storePage(1))
  const ratings = page.getByRole('region', { name: 'Ratings' })

  // already rated, so the button should say Update instead of Submit
  await expect(ratings.getByRole('button', { name: 'Submit rating' })).toHaveCount(0)

  await ratings.getByRole('radio', { name: '1 star' }).check()
  await ratings.getByRole('button', { name: 'Update rating' }).click()

  expect(api.puts).toEqual([1])
  await expect(ratings.getByText('Your rating: 1 out of 5')).toBeVisible()
  await expect(ratings.getByText('3.0 out of 5')).toBeVisible()
  // still 2 ratings, not 3
  await expect(ratings.getByText('2 ratings')).toBeVisible()
})

test('logged out users have to sign in to rate', async ({ page }) => {
  await fakeRatingApi(page, [4], null, false)
  await page.goto(storePage(1))
  const ratings = page.getByRole('region', { name: 'Ratings' })

  await expect(ratings.getByText('4.0 out of 5')).toBeVisible()
  await expect(ratings.getByRole('link', { name: 'Sign in to rate this store' })).toHaveAttribute('href', '/signup')
  await expect(ratings.getByRole('radio')).toHaveCount(0)
})

test('shows an error if saving the rating fails', async ({ page }) => {
  await fakeRatingApi(page, [5], 3)

  // make PUT requests fail
  await page.route('**/api/stores/1/rating', async (route) => {
    if (route.request().method() === 'PUT') {
      return route.fulfill({ status: 500, json: { error: 'Unable to save rating' } })
    }
    return route.fallback()
  })

  await page.goto(storePage(1))
  const ratings = page.getByRole('region', { name: 'Ratings' })

  await ratings.getByRole('radio', { name: '5 stars' }).check()
  await ratings.getByRole('button', { name: 'Update rating' }).click()

  await expect(ratings.getByRole('alert')).toHaveText('Unable to save rating')
  // old rating is still there
  await expect(ratings.getByText('Your rating: 3 out of 5')).toBeVisible()
})

// [GenAI Use] LLM Response End
