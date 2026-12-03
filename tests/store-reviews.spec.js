// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "MERGE-13-17-001"
// [GenAI Use] Prompt: "Review PR #13 and PR #17. Explain what each adds, where the merge conflicts occur,
//                     and why. Should both PRs be merged? If so, in what order?"
// [GenAI Use] Follow-up prompt: "Prepare the merge, then tell me which commands to run."
// [GenAI Use] Model & effort: "GPT-6.2 Astra, effort: High"
// [GenAI Use] Context: "StoreRating.jsx, StoreDetails.jsx and store-reviews.spec.js"
// [GenAI Use] Changes made/location: "Isolated the reviews browser spec cache, stubbed ratings, and scoped the review error assertions."
// [GenAI Use] Reflection: I used AI to understand how the two PRs fit together. One added star ratings and the other
//                         added written reviews. Both added a table at the same spot in the schema, so resolving the
//                         conflict meant keeping both table definitions. I ran the commit, push, and merge commands
//                         myself so I could practice the steps and understand how to handle a similar merge next time.
// [GenAI Use] Documentation -------

// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "REVIEWS-UI-RED-001"
/* [GenAI Use] Prompt: "Move on to the next step. Show a store's reviews on its page and let signed-in users add one. The add-review form goes above the review cards and is replaced by "You've reviewed this store."
once the user has a review there. The form POSTs to the API and shows the new review first, then hides the form. Show the server's error if posting fails. Show a sign-in link if the user is signed out. Show "No reviews yet." if there are no reviews. Show an error if loading fails." */
// [GenAI Use] Model & effort: "Claude Opus 5.5 (claude-opus-5-5). Reasoning effort: Unavailable"
// [GenAI Use] Context: "src/pages/StoreDetails.jsx, src/components/ReviewCard.jsx, src/api/reviews.js, src/api/stores.js, src/auth/AuthProvider.jsx, src/auth/authContext.js, src/App.jsx, server/reviewRoutes.js, tests/site.spec.js, tests/store-details.spec.js, tests/fixtures/stores.js"
// [GenAI Use] Changes made/location: "New file. Red Playwright tests for the Reviews section of the store page: lists reviews from GET /api/stores/:id/reviews, shows 'No reviews yet.' and a load error, a sign-in link when signed out, a form that POSTs a review and shows it first, hides the form once the user has reviewed, and shows the server's error when posting fails."
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "REVIEWS-UI-RED-001"
// [GenAI Use] Prompt: "Red tests for viewing and adding reviews on the store page."

// [GenAI Use] LLM Response Start
import { expect, test } from '@playwright/test'
import { createServer } from 'vite'
import { sampleStores } from './fixtures/stores.js'

const store = sampleStores.find(s => s.name === 'Threadline Apparel')
const account = { email: 'josie@example.test', displayName: 'Josie Bruin', username: 'josiebruin', avatarUrl: null }

const joeReview = { id: 2, author: 'joe_bruin', body: 'Friendly staff.', createdAt: '2026-12-01T18:00:00.000Z' }
const mayaReview = { id: 1, author: 'maya_chen', body: 'Great denim selection.', createdAt: '2026-11-30T23:45:00.000Z' }
const josieReview = { id: 3, author: 'josiebruin', body: 'Love the vintage racks.', createdAt: '2026-12-01T20:00:00.000Z' }

let vite

test.beforeAll(async () => {
  // [GenAI Use] Prompt ID: "MERGE-13-17-001"
  // [GenAI Use] Prompt: "Review both PRs and prepare the ratings and reviews merge."
  // [GenAI Use] LLM Response Start
  vite = await createServer({
    cacheDir: 'node_modules/.vite-playwright-store-reviews',
    server: { host: '127.0.0.1', port: 0 },
  })
  // [GenAI Use] LLM Response End
  await vite.listen()
})

test.afterAll(async () => {
  await vite?.close()
})

// Fakes the store, profile, and reviews API. Returns the bodies the page POSTed.
async function mockApi(page, {
  signedIn = false,
  reviews = [joeReview, mayaReview],
  loadError = null,
  postResponse = { status: 201, json: josieReview },
} = {}) {
  const posted = []
  // [GenAI Use] Prompt ID: "MERGE-13-17-001"
  // [GenAI Use] Prompt: "Review both PRs and prepare the ratings and reviews merge."
  // [GenAI Use] LLM Response Start
  await page.route(`**/api/stores/${store.id}/rating`, route => route.fulfill({
    json: { average: null, count: 0, myRating: null, canRate: signedIn },
  }))
  // [GenAI Use] LLM Response End
  await page.route(`**/api/stores/${store.id}`, route => route.fulfill({ json: store }))
  await page.route('**/api/profile', route => signedIn
    ? route.fulfill({ json: account })
    : route.fulfill({ status: 401, json: { error: 'Please sign in to view your profile' } }))
  await page.route(`**/api/stores/${store.id}/reviews`, route => {
    if (route.request().method() === 'POST') {
      posted.push(route.request().postDataJSON())
      return route.fulfill(postResponse)
    }
    return loadError
      ? route.fulfill({ status: 500, json: { error: loadError } })
      : route.fulfill({ json: reviews })
  })
  return posted
}

const openStore = page => page.goto(new URL(`/stores/${store.id}`, vite.resolvedUrls.local[0]).href)
const reviewCards = page => page.getByRole('article', { name: /^Review by / })
const reviewBox = page => page.getByRole('textbox', { name: 'Your review' })
// [GenAI Use] Prompt ID: "MERGE-13-17-001"
// [GenAI Use] Prompt: "Review both PRs and prepare the ratings and reviews merge."
// [GenAI Use] LLM Response Start
const reviewAlert = page => page.locator('#store-reviews').getByRole('alert')
// [GenAI Use] LLM Response End

test.describe('store reviews', () => {
  test('shows the store\'s reviews as cards, in the order the API returns them', async ({ page }) => {
    await mockApi(page)
    await openStore(page)
    await expect(reviewCards(page)).toHaveCount(2)
    await expect(reviewCards(page).nth(0)).toHaveAccessibleName('Review by joe_bruin')
    await expect(reviewCards(page).nth(0)).toContainText('Friendly staff.')
    await expect(reviewCards(page).nth(1)).toHaveAccessibleName('Review by maya_chen')
    await expect(page.getByText('No reviews yet.')).toHaveCount(0)
  })

  test('says when a store has no reviews yet', async ({ page }) => {
    await mockApi(page, { reviews: [] })
    await openStore(page)
    await expect(page.getByText('No reviews yet.')).toBeVisible()
    await expect(reviewCards(page)).toHaveCount(0)
  })

  test('shows an error when the reviews cannot be loaded', async ({ page }) => {
    await mockApi(page, { loadError: 'Unable to load reviews' })
    await openStore(page)
    await expect(reviewAlert(page)).toContainText('Unable to load reviews')
    await expect(page.getByRole('heading', { name: store.name, level: 1 })).toBeVisible()
  })
})

test.describe('adding a review', () => {
  test('asks signed-out visitors to sign in', async ({ page }) => {
    await mockApi(page)
    await openStore(page)
    await expect(page.getByRole('link', { name: 'Sign in to leave a review' })).toHaveAttribute('href', '/signup')
    await expect(reviewBox(page)).toHaveCount(0)
  })

  test('posts a review and shows it first, then hides the form', async ({ page }) => {
    const posted = await mockApi(page, { signedIn: true })
    await openStore(page)
    await reviewBox(page).fill('Love the vintage racks.')
    await page.getByRole('button', { name: 'Post review' }).click()

    await expect(reviewCards(page)).toHaveCount(3)
    await expect(reviewCards(page).nth(0)).toHaveAccessibleName('Review by josiebruin')
    await expect(reviewCards(page).nth(0)).toContainText('Love the vintage racks.')
    expect(posted).toEqual([{ body: 'Love the vintage racks.' }])
    await expect(page.getByText('You\'ve reviewed this store.')).toBeVisible()
    await expect(reviewBox(page)).toHaveCount(0)
  })

  test('hides the form when the user has already reviewed the store', async ({ page }) => {
    await mockApi(page, { signedIn: true, reviews: [josieReview, mayaReview] })
    await openStore(page)
    await expect(page.getByText('You\'ve reviewed this store.')).toBeVisible()
    await expect(reviewBox(page)).toHaveCount(0)
  })

  test('shows the server\'s error and keeps the text when posting fails', async ({ page }) => {
    await mockApi(page, { signedIn: true, postResponse: { status: 500, json: { error: 'Unable to save review' } } })
    await openStore(page)
    await reviewBox(page).fill('Love the vintage racks.')
    await page.getByRole('button', { name: 'Post review' }).click()

    await expect(reviewAlert(page)).toContainText('Unable to save review')
    await expect(reviewBox(page)).toHaveValue('Love the vintage racks.')
    await expect(reviewCards(page)).toHaveCount(2)
  })
})
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: The Playwright tests for the store reviews feature are comprehensive and cover various scenarios, including viewing existing reviews, handling cases with no reviews, managing errors when loading reviews fails, and testing the review submission process for both signed-in and signed-out users. The tests ensure that the UI behaves correctly in response to API interactions, including displaying appropriate messages. Overall, these tests provide a solid foundation for verifying the functionality of the reviews feature on the store page.
