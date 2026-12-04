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
// [GenAI Use] Context: "src/components/SearchField.jsx, src/pages/StoreDirectory.jsx, tests/site.spec.js"
// [GenAI Use] Changes made/location: "StoreDirectory uses SearchField with its existing filter handler, which resets pagination on input."
// [GenAI Use] Reflection: The small detail I liked here was keeping the directory's search handler. It still resets Show more when you type.
// [GenAI Use] Documentation -------

// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next" continues the Red prompt (TM-HOME-RED-001) in tests/home.spec.js. All TM-HOME prompt IDs are interconnected from that first big prompt in the session.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "The original directory, its StoreCard, and the shared sample catalog."
// [GenAI Use] Changes made/location: "The directory now imports the same records as the homepage and detail route."
// [GenAI Use] Reflection: LLM is updating imports. Read the other files for more on my reflection for these changes.
// [GenAI Use] Documentation -------
import { useMemo, useState } from 'react'
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
// [GenAI Use] Prompt: "Import the shared search field for Store Directory."
// [GenAI Use] LLM Response Start
import SearchField from '../components/SearchField.jsx'
// [GenAI Use] LLM Response End
import StoreCard from '../components/StoreCard.jsx'
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Read the shared catalog in the store directory."
// [GenAI Use] LLM Response Start
import { useFashionStores } from '../stores/useFashionStores.js'
// [GenAI Use] LLM Response End
import { ALL_STORES, categoryOptions, filterStores } from '../stores/storeFilters.js'
import './StoreDirectory.css'

const PAGE_SIZE = 60

function StoreDirectory() {
  const { stores, error } = useFashionStores()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(ALL_STORES)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const categories = useMemo(() => categoryOptions(stores ?? []), [stores])
  const matches = useMemo(() => filterStores(stores ?? [], query, category), [stores, query, category])

  function updateFilter(setter) {
    return value => {
      setter(value)
      setVisibleCount(PAGE_SIZE)
    }
  }
  const search = updateFilter(setQuery)
  const choose = updateFilter(setCategory)

  return (
    <main className="directory-page">
      <header className="directory-header">
        <p className="explore-eyebrow">Directory</p>
        <h1>Store directory</h1>
        <p>Every clothing, accessories, and vintage shop on ThreadMap.</p>
      </header>

      <div className="directory-controls">
        {/* [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
            [GenAI Use] Prompt: "Use the shared field with the directory's filter and pagination handler."
            [GenAI Use] LLM Response Start */}
        <SearchField
          label="Search stores or styles"
          placeholder="Search stores, styles, or neighborhoods"
          value={query}
          onValueChange={search}
        />
        {/* [GenAI Use] LLM Response End */}
        <div className="explore-filters" role="group" aria-label="Store categories">
          {categories.map(tag => (
            <button type="button" key={tag} aria-pressed={tag === category} onClick={() => choose(tag)}>{tag}</button>
          ))}
        </div>
      </div>

      <p className="directory-count" role="status">
        {error ? `Couldn't load stores: ${error}`
          : !stores ? 'Loading stores…'
          : matches.length === 0 ? 'No matching stores'
          : `${matches.length} ${matches.length === 1 ? 'store' : 'stores'}`}
      </p>

      <ul className="directory-grid" aria-label="Directory results">
        {matches.slice(0, visibleCount).map(store => <StoreCard key={store.id} store={store} />)}
      </ul>

      {matches.length > visibleCount && (
        <button type="button" className="directory-more" onClick={() => setVisibleCount(visibleCount + PAGE_SIZE)}>
          Show more stores
        </button>
      )}
    </main>
  )
}

export default StoreDirectory
