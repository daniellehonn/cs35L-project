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
// [GenAI Use] Context: "server/peopleDb.js, server/peopleRoutes.js, server/tables.sql, tests/full-stack.spec.js"
// [GenAI Use] Changes made/location: "Added a private display name to the Friends only fixture and checked both signed-in People search API responses."
// [GenAI Use] Reflection: I thought the old test covered almost everything lol. A blank name can't really leak, so this checks that a real private name stays hidden and can't be searched.
// [GenAI Use] Documentation -------

// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-RED-001"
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
// [GenAI Use] Model & effort: "GPT-6.2 Sol (Codex). Reasoning effort: High"
// [GenAI Use] Context: "AGENTS.md, src/App.jsx, src/components/SiteLayout.jsx, server/tables.sql, tests/site.spec.js,
//                      tests/full-stack.spec.js"
// [GenAI Use] Changes made/location: "Added the MySQL-backed test for partial-username People search and its empty
//                                    state."
// [GenAI Use] Reflection: I decided to prompt for this feature with user stories because I knew roughly what I wanted
//                         for the user experience and how I wanted to implement it, namely using MySQL to have more
//                         examples of the app searching the database as well as build a new feature.
//
//                         The tests themselves are simple. site.spec.js contains one test for the user search bar
//                         that uses a mocked API and is fairly short. Meanwhile, the agent had a new behavior this
//                         time. Since I now have a full-stack.spec.js file, the agent also generated an in-depth
//                         end-to-end test!
//
//                         The end-to-end test covers a very specific case, which I enjoyed seeing. It finds a
//                         Friends only account by partial username, then changes the query and checks that no
//                         users are returned. That covered almost every edge case I could think of!
// [GenAI Use] Documentation -------

// This file is code reuse heaven. Signed Juan Ventura-Romero @ 3:33 am Thursday 12/3/2026

import { expect, test } from '@playwright/test'
import { createServer } from 'vite'
import { createApp } from '../server/app.js'
import { pool } from '../server/db.js'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { env } from 'node:process'

let api
let vite
let baseURL

test.beforeAll(async () => {
  const testDatabase = 'cs35l_profile_test'
  if (env.MYSQL_DATABASE !== testDatabase) {
    throw new Error(`Set MYSQL_DATABASE=${testDatabase} to run the full-stack tests.`)
  }
  const [[row]] = await pool.query('SELECT DATABASE() AS dbName')
  expect(row.dbName).toBe(testDatabase)

  const schema = await readFile(new URL('../server/tables.sql', import.meta.url), 'utf8')
  for (const statement of schema.split(';')) {
    if (statement.trim()) await pool.query(statement)
  }

  api = createApp().listen(0, '127.0.0.1')
  await once(api, 'listening')

  vite = await createServer({
    cacheDir: 'node_modules/.vite-playwright-full-stack', // You see AI taught me this a while back, when my tests were failing. Now I write this myself.
    server: {
      host: '127.0.0.1',
      port: 0,
      proxy: {
        '/api': `http://127.0.0.1:${api.address().port}`,
      },
    },
  })
  await vite.listen()
  baseURL = vite.resolvedUrls.local[0]
})

test.afterAll(async () => {
  await vite?.close()
  if (api) await new Promise(resolve => api.close(resolve))
  await pool.end()
})

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR4AWI6YKn9H4SZGKAAAAAA//+hBN/cAAAABklEQVQDADlKBEvDLolPAAAAAElFTkSuQmCC',
  'base64',
)

async function signUp(page) {
  const username = `e2e${randomUUID().slice(0, 8)}`

  await page.goto(new URL('/signup', baseURL).href)
  await page.getByRole('button', { name: 'Need an account? Sign up' }).click()
  await page.getByLabel('Display name').fill('Playwright Tester')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Email').fill(`${username}@example.test`)
  await page.getByLabel('Password').fill('test-password-123')
  await page.getByRole('button', { name: 'Sign up', exact: true }).click()

  await expect(page.getByRole('link', { name: 'Profile settings' })).toBeVisible()
}

// A combination of "signing up asks for a display name and username and goes to the homepage signed in"
// from site.spec.js with "uploads a resized profile picture" from profile.spec.js.
// Code reuse because I didn't want to write more tests for an end-to-end test.
test('keeps an uploaded avatar after reload', { tag: '@mysql' }, async ({ page }) => {
  await signUp(page)
  const profile = page.getByRole('link', { name: 'Profile settings' })
  await profile.click()

  await page.getByLabel('Upload photo').setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: tinyPng,
  })

  const avatar = profile.locator('img')
  await expect(avatar).toHaveAttribute('src', /\/api\/profile\/avatar/)

  await page.reload()
  await expect(avatar).toHaveAttribute('src', /\/api\/profile\/avatar/)
  await expect.poll(() => avatar.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
})

// Reuses "signing up asks for a display name and username and goes to the homepage signed in"
// and the search steps from "filters by search and category" in site.spec.js.
// Also uses code of "posts a review and shows it first, then hides the form" from store-reviews.spec.js.
// Code reuse because I didn't want to write more tests for an end-to-end test.
test('finds a store and keeps a posted review after reload', { tag: '@mysql' }, async ({ page }) => {
  const storeName = `Juniper Vintage ${randomUUID().slice(0, 8)}`
  await pool.execute(
    `INSERT INTO stores (place_id, name, categories, neighborhood, lat, lon)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [randomUUID(), storeName, JSON.stringify(['commercial.second_hand']), 'Silver Lake', 34.086, -118.27],
  )

  await signUp(page)
  await page.getByRole('link', { name: 'Directory' }).click()
  await page.getByRole('searchbox', { name: /search stores/i }).fill(storeName)
  await page.getByRole('link', { name: new RegExp(storeName) }).click()
  await expect(page.getByRole('heading', { name: storeName })).toBeVisible()

  const reviewText = 'Unique vintage pieces.'
  await page.getByRole('textbox', { name: /review/i }).fill(reviewText)
  await page.getByRole('button', { name: 'Post review' }).click()
  await expect(page.getByText(reviewText, { exact: true })).toBeVisible()

  await page.reload()
  await expect(page.getByText(reviewText, { exact: true })).toBeVisible()
})

// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-RED-001"
// [GenAI Use] Prompt: "Find Friends only accounts by partial username through MySQL."
// [GenAI Use] LLM Response Start
test('finds a Friends only user in MySQL by partial username', { tag: '@mysql' }, async ({ page }) => {
  const suffix = randomUUID().slice(0, 8)
  const username = `vintage-${suffix}`
  const [account] = await pool.execute(
    'INSERT INTO users (email, password_hash) VALUES (?, ?)',
    [`${username}@example.test`, 'unused-in-search-test'],
  )

  try {
    // [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
    // [GenAI Use] Prompt: "Give the Friends only search fixture a distinctive private display name."
    // [GenAI Use] LLM Response Start
    const privateDisplayName = `Private Shopper ${randomUUID()}`
    await pool.execute(
      'INSERT INTO user_profiles (user_id, username, display_name, visibility) VALUES (?, ?, ?, ?)',
      [account.insertId, username, privateDisplayName, 'friends'],
    )
    // [GenAI Use] LLM Response End

    await signUp(page)
    await page.getByRole('link', { name: 'People', exact: true }).click()

    const search = page.getByRole('searchbox', { name: /search people/i })
    await search.fill(`@${suffix.toUpperCase()}`)
    const result = page.getByText(`@${username}`, { exact: true })
    await expect(result).toBeVisible()

    await search.fill(`no-match-${suffix}`)
    await expect(page.getByText('No users found.', { exact: true })).toBeVisible()
    await expect(result).toHaveCount(0)

    // [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
    // [GenAI Use] Prompt: "Verify that the People API hides the display name and excludes it from search."
    // [GenAI Use] LLM Response Start
    const searchUrl = new URL('/api/people/search', baseURL).href
    const byUsername = await page.request.get(searchUrl, { params: { q: username } })
    await expect(byUsername).toBeOK()
    expect(await byUsername.json()).toContainEqual(expect.objectContaining({ username, displayName: null }))

    const byDisplayName = await page.request.get(searchUrl, { params: { q: privateDisplayName } })
    await expect(byDisplayName).toBeOK()
    expect(await byDisplayName.json()).toEqual([])
    // [GenAI Use] LLM Response End
  } finally {
    await pool.execute('DELETE FROM users WHERE id = ?', [account.insertId])
  }
})
// [GenAI Use] LLM Response End
