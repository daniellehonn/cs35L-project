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
// [GenAI Use] Changes made/location: "Added the People navigation and search bar test in the people search suite."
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

import { expect, test } from '@playwright/test'
import { createServer } from 'vite'
import { sampleStores } from './fixtures/stores.js'

const email = 'josie@example.test'
const profile = {
  email,
  displayName: 'Josie Bruin',
  username: 'josiebruin',
  bio: '',
  visibility: 'public',
  emailNotifications: false,
  area: '',
  avatarUrl: null,
}
let vite

test.beforeAll(async () => {
  vite = await createServer({
    cacheDir: 'node_modules/.vite-playwright-site',
    server: { host: '127.0.0.1', port: 0 },
  })
  await vite.listen()
})

test.afterAll(async () => {
  await vite?.close()
})

async function mockApi(page, { signedIn = false, stores = sampleStores, account = profile } = {}) {
  const session = { signedIn, logouts: 0, signupBody: null }
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
  }))
  await page.route('**/api/stores', route => route.fulfill({ json: stores }))
  await page.route('**/api/profile', route => session.signedIn
    ? route.fulfill({ json: account })
    : route.fulfill({ status: 401, json: { error: 'Please sign in to view your profile' } }))
  for (const mode of ['login', 'signup']) {
    await page.route(`**/api/${mode}`, route => {
      if (mode === 'signup') session.signupBody = route.request().postDataJSON()
      session.signedIn = true
      return route.fulfill({ json: { email } })
    })
  }
  await page.route('**/api/logout', route => {
    session.signedIn = false
    session.logouts++
    return route.fulfill({ json: { ok: true } })
  })
  return session
}

const visit = (page, path) => page.goto(new URL(path, vite.resolvedUrls.local[0]).href)
const nav = page => page.getByRole('navigation', { name: 'Main navigation' })

test.describe('site header', () => {
  test('offers sign up and log in when signed out', async ({ page }) => {
    await mockApi(page)
    await visit(page, '/')
    await expect(nav(page).getByRole('link', { name: 'Sign up / Log in' })).toBeVisible()
    await expect(nav(page).getByRole('button', { name: 'Log out' })).toHaveCount(0)
    await expect(nav(page).getByRole('link', { name: 'Profile' })).toHaveCount(0)
  })

  test('shows a profile picture button instead of sign up when signed in', async ({ page }) => {
    await mockApi(page, { signedIn: true })
    await visit(page, '/')
    const avatar = nav(page).getByRole('link', { name: 'Profile settings' })
    await expect(avatar).toBeVisible()
    await expect(avatar).toContainText('JB')
    await expect(nav(page).getByRole('link', { name: 'Sign up / Log in' })).toHaveCount(0)
    await expect(nav(page).getByRole('button', { name: 'Log out' })).toHaveCount(0)

    await avatar.click()
    await expect(page).toHaveURL(/\/profile$/)
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
  })

  test('shows the uploaded picture in the header', async ({ page }) => {
    await mockApi(page, { signedIn: true, account: { ...profile, avatarUrl: '/api/profile/avatar?v=1' } })
    await page.route('**/api/profile/avatar?v=1', route => route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"/>',
    }))
    await visit(page, '/')
    await expect(nav(page).getByRole('link', { name: 'Profile settings' }).locator('img'))
      .toHaveAttribute('src', '/api/profile/avatar?v=1')
  })

  test('logs out from the profile page', async ({ page }) => {
    const session = await mockApi(page, { signedIn: true })
    await visit(page, '/profile')
    await page.getByRole('main').getByRole('button', { name: 'Log out' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(nav(page).getByRole('link', { name: 'Sign up / Log in' })).toBeVisible()
    expect(session.logouts).toBe(1)
  })

  test('keeps the same header while moving between pages and marks the current one', async ({ page }) => {
    await mockApi(page, { signedIn: true })
    await visit(page, '/')
    await nav(page).getByRole('link', { name: 'Directory' }).click()
    await expect(page).toHaveURL(/\/stores$/)
    await expect(page.getByRole('heading', { name: 'Store directory', level: 1 })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Directory' })).toHaveAttribute('aria-current', 'page')

    await nav(page).getByRole('link', { name: 'Profile settings' }).click()
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Profile settings' })).toHaveAttribute('aria-current', 'page')

    await nav(page).getByRole('link', { name: 'Explore' }).click()
    await expect(page.getByRole('list', { name: 'Store results' })).toBeVisible()
  })
})

test.describe('sign up and log in', () => {
  test('logging in goes to the homepage signed in', async ({ page }) => {
    await mockApi(page)
    await visit(page, '/signup')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('secret123')
    await page.getByRole('button', { name: 'Log in', exact: true }).click()

    await expect(page).toHaveURL(/\/$/)
    await expect(nav(page).getByRole('link', { name: 'Profile settings' })).toBeVisible()
  })

  test('signing up asks for a display name and username and goes to the homepage signed in', async ({ page }) => {
    const session = await mockApi(page)
    await visit(page, '/signup')
    await page.getByRole('button', { name: 'Need an account? Sign up' }).click()
    await page.getByLabel('Display name').fill('Josie Bruin')
    await page.getByLabel('Username').fill('josiebruin')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('secret123')
    await page.getByRole('button', { name: 'Sign up', exact: true }).click()

    await expect(page).toHaveURL(/\/$/)
    await expect(nav(page).getByRole('link', { name: 'Profile settings' })).toBeVisible()
    expect(session.signupBody).toEqual({ displayName: 'Josie Bruin', username: 'josiebruin', email, password: 'secret123' })
  })

  test('opens on the log in form, which only asks for email and password', async ({ page }) => {
    await mockApi(page)
    await visit(page, '/signup')
    await expect(page.getByRole('heading', { name: 'Log in', level: 1 })).toBeVisible()
    await expect(page.getByLabel('Display name')).toHaveCount(0)
    await expect(page.getByLabel('Username')).toHaveCount(0)
  })

  test('shows the error from the server', async ({ page }) => {
    await mockApi(page)
    await page.route('**/api/login', route => route.fulfill({ status: 401, json: { error: 'Invalid login credentials' } }))
    await visit(page, '/signup')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('wrong-password')
    await page.getByRole('button', { name: 'Log in', exact: true }).click()

    await expect(page.getByRole('alert')).toHaveText('Invalid login credentials')
    await expect(page).toHaveURL(/\/signup$/)
  })

  test('sends signed-in visitors home', async ({ page }) => {
    await mockApi(page, { signedIn: true })
    await visit(page, '/signup')
    await expect(page).toHaveURL(/\/$/)
  })
})

test.describe('store directory', () => {
  test('lists stores as links to their pages', async ({ page }) => {
    await mockApi(page)
    await visit(page, '/stores')
    const card = page.getByRole('link', { name: /Threadline Apparel/ })
    await expect(card).toBeVisible()
    await card.click()
    await expect(page).toHaveURL(/\/stores\/4$/)
  })

  test('filters by search and category', async ({ page }) => {
    await mockApi(page)
    await visit(page, '/stores')
    const results = page.getByRole('list', { name: 'Directory results' })
    await page.getByRole('searchbox', { name: /search stores/i }).fill('loop')
    await expect(results.getByRole('link')).toHaveCount(1)
    await expect(results.getByRole('link', { name: /Loop & Latch/ })).toBeVisible()

    await page.getByRole('searchbox', { name: /search stores/i }).fill('')
    await page.getByRole('button', { name: 'Vintage', exact: true }).click()
    await expect(results.getByRole('link')).toHaveCount(1)
    await expect(results.getByRole('link', { name: /Second Sunday Vintage/ })).toBeVisible()
  })

  test('shows more stores on request', async ({ page }) => {
    const many = Array.from({ length: 75 }, (_, i) => ({
      ...sampleStores[3],
      id: 1000 + i,
      name: `Shop ${String(i).padStart(2, '0')}`,
    }))
    await mockApi(page, { stores: many })
    await visit(page, '/stores')
    const results = page.getByRole('list', { name: 'Directory results' })
    await expect(results.getByRole('link')).toHaveCount(60)
    await page.getByRole('button', { name: 'Show more stores' }).click()
    await expect(results.getByRole('link')).toHaveCount(75)
    await expect(page.getByRole('button', { name: 'Show more stores' })).toHaveCount(0)
  })
})

// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-RED-001"
// [GenAI Use] Prompt: "Add a user search bar as the first slice of user-to-user interactions."
// [GenAI Use] LLM Response Start
test.describe('people search', () => {
  test('opens People with a user search bar from the signed-in navigation', async ({ page }) => {
    await mockApi(page, { signedIn: true })
    await visit(page, '/')
    await nav(page).getByRole('link', { name: 'People', exact: true }).click()

    await expect(nav(page).getByRole('link', { name: 'People', exact: true }))
      .toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('searchbox', { name: /search people/i })).toBeVisible()
  })
})
// [GenAI Use] LLM Response End
