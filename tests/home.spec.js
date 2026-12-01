// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "VITE-EPERM-001"
// [GenAI Use] Prompt: "Investigate and fix the Vite EPERM dependency-cache rename warning seen during npm test."
// [GenAI Use] Model & effort: "GPT-6.0 Luna (Github Copilot). Reasoning effort: High."
// [GenAI Use] Context: "AGENTS.md, tests/home.spec.js, tests/profile.spec.js, and vite.config.js."
// [GenAI Use] Changes made/location: "Isolated this browser spec's Vite dependency cache in its beforeAll setup."
// [GenAI Use] Reflection: These changes were made when I was running the tests on my laptop (Windows) and ran into an EPERM error.
//                         I used GitHub Copilot Auto inside my IDE because I had a feeling the error was a simple debugging issue
//                         with the test and more likely a small issue than something high-level. Auto selected GPT-6.0 Luna on High
//                         reasoning.
//
//                         After reading the explanation and reviewing its code, the change was clear. The cache was shared before
//                         this small code change. When the specs ran, Vite would try editing the same cache file at the same time.
//
//                         The fix was simple: give each spec its own cache folder.
//
//                         This was done before site.spec.js and store-details.spec.js were created. They were added when Danielle merged
//                         her branch into main. Because I understood what the LLM's code did and why it was important, I also added the
//                         separate cache folders to those specs to prevent an error, although the tests passed locally without them.
//
//                         After the change, all 94 tests passed with 11 workers and no EPERM errors.
// [GenAI Use] Documentation -------

// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-RED-001"
/* [GenAI Use] Prompt: "Frontend-Revamp Coding Session: Figma Implementation

Read and follow AGENTS.md, including the GenAI documentation rules, design principles, testing workflow, and my commit checkpoints.

Don’t change any code yet.

Goal:
Build the homepage frontend of our existing CS 35L app using the attached Figma screenshot as a rough design reference.

Design reference:
See the attached screenshot. Also review the existing userprofile.jsx and userprofile.css for additional styling and component references.

Page(s) to build:
Home.jsx and any supporting components or style files needed for the homepage.

Design direction:

- Treat the screenshot as a rough mockup. Take design liberty with the layout, spacing, typography, colors, sizing, and interactions.
- Use its main structure as a starting point: a searchable/filterable store list, an interactive map, and information about the selected store.
- Keep the design consistent with the existing user profile page while improving the homepage’s usability.
- Use general or location-aware wording throughout. The Westwood/UCLA labels and sample content in the mockup are placeholders.
- Allow users to explore different locations. Keep map bounds, searches, and location labels driven by the selected area and available store data.
- When implementation begins, create a folder named "Figma Mockups" in the project root and save the attached screenshot there as "homepage-mockup.png" for reference throughout development.

Navigation:

- Consider adding a navbar or menu for navigating to other existing pages and sections of the app.
- Inspect the existing routes first, then explain your proposed navigation structure, placement, and mobile behavior.

Map and location:

- The map should support using the user’s current location with their permission.
- Provide a manual location option if permission is denied, location is unavailable, or the user wants to explore somewhere else.
- Keep the map, store list, and selected-store details consistent as the user interacts with them.
- Use existing store data and location functionality where available. Show clear empty states when an area has no available results.
- Inspect the existing map and location setup. Explain whether additional APIs or services are needed for map display, location search, or store discovery.
- Identify any required dependencies, API keys, costs, or backend changes before implementation.

Other requirements:

- Follow the existing React SPA architecture and project conventions.
- Inspect existing components, styles, routes, and dependencies before proposing new ones.
- Reuse existing components and suitable open-source components where they fit the design.
- My preferred source for additional frontend components is React Bits: https://reactbits.dev/
- Explain any proposed new dependencies.
- Preserve existing functionality, including navigation, API connections, forms, and authentication.
- Keep the implementation focused on the requested homepage work.
- Use provided or existing assets where available. Flag missing assets before substituting them.
- Identify which controls shown in the mockup can connect to existing functionality and which require additional support.
- Since the screenshot shows one viewport, explain your proposed responsive layout for desktop and mobile.
- Keep the interface accessible, including semantic elements, form labels, keyboard navigation, and visible focus states.

Your first response should:

1. Summarize the relevant existing frontend structure.
2. Explain how the mockup maps to existing and proposed components.
3. Describe your proposed navigation, map/location behavior, and responsive layout.
4. Identify the files you expect to change and any additional APIs or dependencies needed.
5. Describe the implementation slices and how you will verify them.
6. Ask about missing information that materially affects the design or behavior.

Wait for my instruction before editing.

During implementation, follow the Red → Green → Refactor checkpoints in AGENTS.md for behavior changes. Stop at each commit checkpoint so I can write the commit.

Use visual checks for styling changes. Compare the result with the mockup’s general structure and explain intentional design differences.

After each slice, explain what changed, what you verified, and anything that still needs my review."
*/
// [GenAI Use] Model & effort: "GPT-6.2 (Codex) Reasoning effort: Max"
// [GenAI Use] Context: "AGENTS.md, tests/profile.spec.js, src/pages/Home.jsx, src/api/stores.js, Figma Mockups/homepage-mockup.md, and the three frontend-only Red tests agreed on in chat."
// [GenAI Use] Changes made/location: "Added the homepage browser setup and three tests covering initial results, selection in both directions, and filtering through zero results and recovery."

/* [GenAI Use] Reflection: My prompt resulted in the agent asking for plenty of clarification before implementation. Specifically, it asked whether stores actually exist in a database with
                           coordinates and usable photos, whether the Explore page should show all directory categories or focus only on clothing and accessories, and whether discovery
                           outside of the catalog should be included.

                           I decided to actually discuss the implementation of accepting stores not in the database and ways to fill in the database, such as Geoapify, ZIP datasets, or simply
                           importing real stores later. I took notes on possible implementations but ultimately refocused the agent on the frontend task. I will pass on the notes to my team,
                           however.

                           For the frontend Red step, the agent suggested tests that check:
                            - Opening the / route shows the demo stores in the list and on the map.
                            - Selecting a map pin highlights the matching row and opens its preview, and selecting a different row updates the pin and preview.
                            - Filtering to Accessories updates both the list and the pins.
                            - A search with zero matches shows an empty state.

                           I took a quick look over the tests. The agent made tests that follow my preference for Playwright and match what I would expect for a primarily frontend slice.
                           As with most AI, these test titles feel lengthy. Otherwise, the tests are as I expected.

                           expectSelectedStore() checks that exactly 1 store is selected at a time in the list and map, with its matching preview displayed.
                           Filters stay intact when the search bar is cleared. This is a decision based on preference that I agree with, as it lets me keep my filters across searches.
                           Tests replace map-tile requests with a blank tile, which keeps tile-loading failures from affecting tests of store views or detail displays.
                           One limitation I noted was that a zoom button visibility test was implemented, but it did not check whether zooming in and out actually worked.

                           I ran npm test for the Red step. It ran 17 tests: 14 passed and 3 failed, taking 23.5 seconds.

                           tests\home.spec.js:155:1 › opens with clothing and accessories stores in the list and within the map view
                           tests\home.spec.js:170:1 › keeps a pin, its result, and the store preview selected together
                           tests\home.spec.js:185:1 › filters results and pins together and clears the preview on an empty search

                           All 3 failed at expect(locator).toBeVisible(), reporting "element(s) not found" after a 5000ms timeout:
                            - The first could not find the list named "Store results".
                            - The second could not find the "Select Threadline Apparel" button within that list.
                            - The third could not find the "Accessories" button.

                           These matched the missing homepage elements I expected before implementation. The 14 existing profile tests included in this run passed.
*/
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "TM-HOME-RED-001"
// [GenAI Use] Prompt Summary: "Write the first frontend-only homepage and map Red tests."
// [GenAI Use] LLM Response Start
import { expect, test } from '@playwright/test'
import { createServer } from 'vite'
import { sampleStores } from './fixtures/stores.js'

const clothingStore = 'Threadline Apparel'
const accessoriesStore = 'Loop & Latch'
let vite

test.beforeAll(async () => {
  // [GenAI Use] Prompt ID: "VITE-EPERM-001"
  // [GenAI Use] Prompt: "Isolate each browser spec's Vite dependency cache."
  // [GenAI Use] LLM Response Start
  vite = await createServer({
    cacheDir: 'node_modules/.vite-playwright-home',
    server: { host: '127.0.0.1', port: 0 },
  })
  // [GenAI Use] LLM Response End
  await vite.listen()
})

test.afterAll(async () => {
  await vite?.close()
})

test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
  }))
  await page.route('**/api/stores', route => route.fulfill({ json: sampleStores }))
  await page.goto(new URL('/', vite.resolvedUrls.local[0]).href)
})

function storeViews(page) {
  return {
    results: page.getByRole('list', { name: 'Store results' }),
    map: page.getByRole('region', { name: 'Store map' }),
    preview: page.getByRole('region', { name: 'Selected store' }),
  }
}

function selectStoreButton(view, name) {
  return view.getByRole('button', { name: `Select ${name}`, exact: true })
}

async function expectSelectedStore({ results, map, preview }, name) {
  for (const view of [results, map]) {
    const selected = view.getByRole('button', { name: /^Select /, pressed: true })
    await expect(selected).toHaveCount(1)
    await expect(selected).toHaveAccessibleName(`Select ${name}`)
  }
  await expect(preview.getByRole('heading', { name, exact: true })).toBeVisible()
}

test('opens with clothing and accessories stores in the list and within the map view', async ({ page }) => {
  const { results, map } = storeViews(page)
  await expect(results).toBeVisible()
  await expect(map).toBeVisible()
  for (const name of [clothingStore, accessoriesStore]) {
    await expect(selectStoreButton(results, name)).toBeVisible()
    await expect(selectStoreButton(map, name)).toBeInViewport()
  }
  for (const view of [results, map]) {
    await expect(selectStoreButton(view, 'Bruin Books')).toHaveCount(0)
  }
  await expect(map.getByRole('button', { name: 'Zoom in', exact: true })).toBeVisible()
  await expect(map.getByRole('button', { name: 'Zoom out', exact: true })).toBeVisible()
})

test('keeps a pin, its result, and the store preview selected together', async ({ page }) => {
  const views = storeViews(page)
  const clothingRow = selectStoreButton(views.results, clothingStore)
  await expect(clothingRow).toBeVisible()
  await clothingRow.click()
  await expectSelectedStore(views, clothingStore)

  await selectStoreButton(views.map, accessoriesStore).click()
  await expectSelectedStore(views, accessoriesStore)

  await clothingRow.focus()
  await clothingRow.press('Enter')
  await expectSelectedStore(views, clothingStore)
})

test('filters results and pins together and clears the preview on an empty search', async ({ page }) => {
  const views = storeViews(page)
  const accessories = page.getByRole('button', { name: 'Accessories', exact: true })
  const search = page.getByRole('searchbox', { name: /search stores/i })
  await expect(accessories).toBeVisible()

  await search.fill('threadline')
  for (const view of [views.results, views.map]) {
    await expect(selectStoreButton(view, clothingStore)).toBeVisible()
    await expect(selectStoreButton(view, accessoriesStore)).toHaveCount(0)
  }
  await search.fill('')
  await selectStoreButton(views.results, clothingStore).click()
  await accessories.click()
  for (const view of [views.results, views.map]) {
    await expect(selectStoreButton(view, accessoriesStore)).toBeVisible()
    await expect(selectStoreButton(view, clothingStore)).toHaveCount(0)
  }
  await expect(views.preview.getByRole('heading', { name: clothingStore, exact: true })).toHaveCount(0)
  await selectStoreButton(views.results, accessoriesStore).click()
  await expectSelectedStore(views, accessoriesStore)

  await search.fill('zzzz-no-such-shop')
  const emptyMessage = page.getByRole('status').filter({ hasText: /\b(no|0) (matching )?(stores|results)\b/i })
  await expect(emptyMessage).toBeVisible()
  await expect(views.map).toBeVisible()
  for (const view of [views.results, views.map]) {
    await expect(view.getByRole('button', { name: /^Select / })).toHaveCount(0)
  }
  await expect(views.preview.getByRole('heading', { name: accessoriesStore })).toHaveCount(0)
  await expect(views.preview.getByRole('link', { name: /view store/i })).toHaveCount(0)

  await search.fill('')
  for (const view of [views.results, views.map]) {
    await expect(selectStoreButton(view, accessoriesStore)).toBeVisible()
    await expect(selectStoreButton(view, clothingStore)).toHaveCount(0)
  }
})

test('shows a store image and falls back to the monogram when an image fails', async ({ page }) => {
  const withImages = sampleStores.map(store => ({
    ...store,
    image: { [clothingStore]: 'https://images.test/threadline.svg', [accessoriesStore]: 'https://images.test/missing.svg' }[store.name] ?? null,
  }))
  await page.route('**/api/stores', route => route.fulfill({ json: withImages }))
  await page.route('https://images.test/**', route => route.request().url().endsWith('threadline.svg')
    ? route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"/>' })
    : route.fulfill({ status: 404 }))
  await page.reload()

  const { results } = storeViews(page)
  await expect(selectStoreButton(results, clothingStore).locator('img')).toHaveAttribute('src', 'https://images.test/threadline.svg')
  const accessoriesRow = selectStoreButton(results, accessoriesStore)
  await expect(accessoriesRow.locator('img')).toHaveCount(0)
  await expect(accessoriesRow).toContainText('LL')
})

test('says when the stores cannot be loaded', async ({ page }) => {
  await page.route('**/api/stores', route => route.fulfill({ status: 500, json: { error: 'Unable to load stores' } }))
  await page.reload()
  await expect(page.getByRole('status').filter({ hasText: /couldn.t load stores/i })).toBeVisible()
})

const crowdedStores = Array.from({ length: 6 }, (_, i) => ({
  id: 100 + i,
  name: `Crowded Shop ${i}`,
  categories: ['Clothing'],
  neighborhood: 'Downtown',
  location: `${100 + i} Main Street`,
  coordinates: [34.0407 + i * 0.0004, -118.2468],
  hours: null,
  phone: null,
  description: null,
  styles: [],
  monogram: 'CS',
  swatch: 'sage',
  image: null,
}))

async function showCrowd(page) {
  await page.route('**/api/stores', route => route.fulfill({ json: [...sampleStores, ...crowdedStores] }))
  await page.reload()
  return storeViews(page)
}

test('groups crowded pins into a cluster that zooms in when clicked', async ({ page }) => {
  const { map } = await showCrowd(page)
  const cluster = map.getByRole('button', { name: '6 stores, zoom in' })
  await expect(cluster).toBeVisible()
  await expect(selectStoreButton(map, 'Crowded Shop 0')).toHaveCount(0)

  await cluster.click()
  await expect(selectStoreButton(map, 'Crowded Shop 0')).toBeInViewport()
})

test('reveals a clustered pin when its store is chosen from the list', async ({ page }) => {
  const views = await showCrowd(page)
  await selectStoreButton(views.results, 'Crowded Shop 4').click()
  await expect(selectStoreButton(views.map, 'Crowded Shop 4')).toBeInViewport()
  await expectSelectedStore(views, 'Crowded Shop 4')
})
// [GenAI Use] LLM Response End
