// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "REVIEWCARD-RED-001"
/* [GenAI Use] Prompt: "User: Front end web developer creating a clothing store web app where user can leave reviews for stores they've shopped at.
Context: Create a ReviewCard that contains the following informations:
- user (who posted the review)
- review
- time and date
(Follow-up answers: use Playwright for tests; show an absolute date and time.) */
// [GenAI Use] Model & effort: "Claude Opus 5.5 (claude-opus-5-5). Reasoning effort: Unavailable"
// [GenAI Use] Context: "src/components/ReviewCard.jsx, src/components/ReviewCard.css, src/components/StoreCard.jsx, src/pages/StoreDetails.jsx, tests/store-details.spec.js, vite.config.js, notes.txt, AGENTS.md"
// [GenAI Use] Changes made/location: "New file. Red tests for ReviewCard: author, review text, posted date/time in a <time> element, anonymous fallback, and review text rendered as plain text."

// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "REVIEWCARD-RED-001"
// [GenAI Use] Prompt: "Create a ReviewCard showing the user, review, and time and date."
// [GenAI Use] LLM Response Start
import { expect, test } from '@playwright/test'
import { createServer } from 'vite'

const harnessPath = '/review-card-harness'
const harnessHtml = `<!doctype html>
<html><body>
  <div id="root"></div>
  <script type="module" src="/tests/fixtures/mountReviewCard.jsx"></script>
</body></html>`

let vite

test.beforeAll(async () => {
  vite = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  await vite.listen()
})

test.afterAll(async () => {
  await vite?.close()
})

// Fixed locale and time zone so the formatted date is the same on every machine.
test.use({ locale: 'en-US', timezoneId: 'America/Los_Angeles' })

const sampleReview = {
  author: 'Maya Chen',
  body: 'Great denim selection and the staff helped me find my size.',
  createdAt: '2026-11-30T23:45:00.000Z', // Nov 30, 2026, 3:45 PM in Los Angeles
}

async function mountReviewCard(page, review) {
  const url = new URL(harnessPath, vite.resolvedUrls.local[0]).href
  // Run the page through Vite so the React plugin's preamble is injected.
  const body = await vite.transformIndexHtml(harnessPath, harnessHtml)
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body }))
  await page.goto(url)
  await page.waitForFunction(() => typeof window.mountReviewCard === 'function')
  await page.evaluate(r => window.mountReviewCard(r), review)
  return page.getByRole('article')
}

test('shows who posted the review', async ({ page }) => {
  const card = await mountReviewCard(page, sampleReview)
  await expect(card).toHaveAccessibleName('Review by Maya Chen')
  await expect(card.getByText('Maya Chen', { exact: true })).toBeVisible()
})

test('shows the review text', async ({ page }) => {
  const card = await mountReviewCard(page, sampleReview)
  await expect(card.getByText(sampleReview.body)).toBeVisible()
})

test('shows the date and time it was posted, in local time', async ({ page }) => {
  const card = await mountReviewCard(page, sampleReview)
  const time = card.locator('time')
  await expect(time).toHaveAttribute('datetime', sampleReview.createdAt)
  // \s also matches the narrow no-break space some browsers put before "PM".
  await expect(time).toHaveText(/^Nov 30, 2026, 3:45\sPM$/)
})

test('uses local time even when the date differs from UTC', async ({ page }) => {
  // 07:30 UTC on Dec 1 is still Nov 30 in Los Angeles.
  const card = await mountReviewCard(page, { ...sampleReview, createdAt: '2026-12-01T07:30:00.000Z' })
  await expect(card.locator('time')).toHaveText(/^Nov 30, 2026, 11:30\sPM$/)
})

test('falls back to "Anonymous" when the author is missing or blank', async ({ page }) => {
  const card = await mountReviewCard(page, { ...sampleReview, author: '   ' })
  await expect(card).toHaveAccessibleName('Review by Anonymous')
  await expect(card.getByText('Anonymous', { exact: true })).toBeVisible()
})

test('shows review text as plain text, not HTML', async ({ page }) => {
  const body = '<b>Loved it</b> & would shop again'
  const card = await mountReviewCard(page, { ...sampleReview, body })
  await expect(card.getByText(body)).toBeVisible()
  await expect(card.locator('b')).toHaveCount(0)
})

// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: Looking at the code, the LLM created a new tests for the review cards. The tests check for the presence of the author, review text, and the correct formatting of the date and time. It also included a fallback for anonymous reviews and ensured that review text is rendered as plain text. The component is designed to be reusable and can be integrated into the StoreDetails page to display user reviews. The tests are written using Playwright. Overall, the code is well-structured and follows best practices for React component development and testing.