// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-REFACTOR-001"
// [GenAI Use] Prompt: "next slice refactor go" Continues the homepage Red prompt & Green slice
// [GenAI Use] Model & effort: "GPT-6.2 (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "Continues the homepage Red prompt (TM-HOME-RED-001 in tests/home.spec.js) and Green slice (TM-HOME-GREEN-001). Reviewed src/pages/Home.jsx, src/api/stores.js, and src/components/StoreMap.jsx."
// [GenAI Use] Changes made/location: "Moved the category and text matching rules into filterCatalog and called it from Home's memoized results."
// [GenAI Use] Reflection: I took a quick look at the Git changes & just read the code written. The prompt ran fast &
//                         the changes are very short, as expected.
//
//                         The primary change is a simple quality-of-life function called filterCatalog, which changes
//                         the long memo line into a short call to a function. The function itself has essentially no new
//                         code and is essentially just a copy-paste of the earlier memo line. Overall, this is acceptable
//                         for a refactor slice.
//
//                         One small difference is that it skips stores outside the selected category before collecting
//                         their search fields. All 17 tests still passed on the Refactor rerun with three workers,
//                         including the three homepage tests.
//
//                         Right now the function reads the homepage's clothing and accessories catalog directly.
//                         There's a possible opportunity to reuse this on the directory page, albeit as I am writing
//                         this, Cherry is actually working on her own filter for the directory. And even though I
//                         told her to look at my branch, it currently doesn't have the quality-of-life function that
//                         would make it clear what code is reusable, so I'm gonna push this as fast as I can LOL.
// [GenAI Use] Documentation -------

// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next" continues the Red prompt (TM-HOME-RED-001) in tests/home.spec.js. All TM-HOME prompt IDs are interconnected from that first big prompt in the session.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "tests/home.spec.js (homepage brief and accepted Red tests), Figma Mockups/homepage-mockup.png, src/pages/UserProfile.jsx and UserProfile.css, and the shared demo catalog."
// [GenAI Use] Changes made/location: "Home now renders navigation, search and filters, store selection, map, preview, detail links, and a small-screen List/Map switch."
// [GenAI Use] Reflection: The agent added searching functionality (searching the JavaScript array as we will do the SQL
//                         database later). A small design decision made by it was offering a reset if searching returned
//                         nothing. One I would've personally made. Ultimately, this file acts as a “bring it all together,”
//                         with most of the work coming from the ones in the API and the StoreMap.jsx component. The
//                         integration and functionality of the aforementioned component are very simple and usable.
//
//                         One small note is also the purely custom frontend components. Something I found personally
//                         interesting. However, this is ultimately an advantage of using coding agents, as the agent's custom
//                         components match our original Figma mockup in a way that editing open-source components would
//                         simply not be able to replicate without a major refactor.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Build the homepage and keep list selection, map pins, and preview in sync."
// [GenAI Use] LLM Response Start
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { sampleStores } from '../api/stores.js'
import StoreMap from '../components/StoreMap.jsx'
import './Home.css'

const departments = ['Clothing', 'Accessories']
const catalog = sampleStores.filter(store => store.categories.some(tag => departments.includes(tag)))
const categories = [...new Set([...departments, ...catalog.flatMap(store => store.categories)])]
const allStores = 'All stores'

// [GenAI Use] Prompt ID: "TM-HOME-REFACTOR-001"
// [GenAI Use] Prompt: "Extract the homepage catalog matching rules."
// [GenAI Use] LLM Response Start
function filterCatalog(query, category) {
  const searchText = query.trim().toLowerCase()
  return catalog.filter(store => {
    if (category !== allStores && !store.categories.includes(category)) {
      return false
    }
    const searchFields = [store.name, store.neighborhood, ...store.categories, ...store.styles]
    return searchFields.some(field => field.toLowerCase().includes(searchText))
  })
}
// [GenAI Use] LLM Response End

function ExploreHeader() {
  const [open, setOpen] = useState(false)
  const menuButton = useRef(null)
  function closeOnEscape(event) {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      menuButton.current.focus()
    }
  }

  return (
    <header className="explore-header" onKeyDown={closeOnEscape}>
      <Link className="explore-brand" to="/" aria-label="ThreadMap home">
        <span className="explore-brand-mark" aria-hidden="true">✧</span>
        <span>THREAD<b>MAP</b></span>
      </Link>
      <button type="button" ref={menuButton} className="explore-menu-button"
        aria-expanded={open} aria-controls="explore-nav" onClick={() => setOpen(!open)}>Menu</button>
      <nav id="explore-nav" aria-label="Main navigation" data-open={open}
        onClick={() => setOpen(false)}>
        <Link to="/" aria-current="page">Explore</Link>
        <Link to="/stores">Directory</Link>
        <Link to="/profile">Profile</Link>
        <Link className="explore-account" to="/signup">Sign up / Log in</Link>
      </nav>
    </header>
  )
}

function StoreSwatch({ store }) {
  return <span className={`shop-swatch swatch-${store.swatch}`} aria-hidden="true">{store.monogram}</span>
}

function StorePreview({ store, inline = false }) {
  return (
    <section className={`shop-preview${inline ? ' shop-preview-inline' : ''}`} aria-label="Selected store">
      {!inline && <StoreSwatch store={store} />}
      <div className="shop-preview-copy">
        {!inline && <p className="explore-eyebrow">{store.neighborhood}</p>}
        <h2>{store.name}</h2>
        <p className="shop-description">{store.description}</p>
        <div className="shop-preview-actions">
          <span><strong>Hours</strong> {store.hours}</span>
          <Link to={`/stores/${store.id}`}>View store <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(allStores)
  const [selectedId, setSelectedId] = useState(catalog[0]?.id)
  const [mobileView, setMobileView] = useState('list')
  // [GenAI Use] Prompt ID: "TM-HOME-REFACTOR-001"
  // [GenAI Use] Prompt: "Use the extracted catalog filter for the shared homepage results."
  // [GenAI Use] LLM Response Start
  const matches = useMemo(() => filterCatalog(query, category), [query, category])
  // [GenAI Use] LLM Response End
  const selected = matches.find(store => store.id === selectedId) ?? matches[0]

  return (
    <div className="explore-page">
      <ExploreHeader />
      <main className="explore-layout" data-view={mobileView}>
        <div className="explore-browse">
          <header className="explore-intro">
            <p className="explore-eyebrow">Demo catalog</p>
            <h1>Find your next favorite fit.</h1>
            <p>Explore clothing and accessories by style or neighborhood.</p>
          </header>
          <label className="explore-search">
            <span className="explore-search-icon" aria-hidden="true" />
            <span className="explore-sr-only">Search stores or styles</span>
            <input type="search" placeholder="Search stores or styles" value={query}
              onChange={event => setQuery(event.target.value)} />
          </label>
          <div className="explore-filters" role="group" aria-label="Store categories">
            {[allStores, ...categories].map(tag => (
              <button type="button" key={tag} aria-pressed={tag === category}
                onClick={() => setCategory(tag)}>{tag}</button>
            ))}
          </div>
          <div className="explore-results-bar">
            <p role="status">{matches.length === 0 ? 'No matching stores'
              : `${matches.length} ${matches.length === 1 ? 'store' : 'stores'}`}</p>
            <div className="explore-view-switch" role="group" aria-label="Explore view">
              <button type="button" aria-pressed={mobileView === 'list'} onClick={() => setMobileView('list')}>List</button>
              <button type="button" aria-pressed={mobileView === 'map'} onClick={() => setMobileView('map')}>Map</button>
            </div>
          </div>
          {matches.length === 0 && (
            <button type="button" className="explore-reset" onClick={() => { setQuery(''); setCategory(allStores) }}>
              Clear search and filters
            </button>
          )}
          <ul className="explore-results" aria-label="Store results">
            {matches.map(store => (
              <li key={store.id}>
                <button type="button" className="shop-result" aria-label={`Select ${store.name}`}
                  aria-pressed={store.id === selected?.id} onClick={() => setSelectedId(store.id)}>
                  <StoreSwatch store={store} />
                  <span className="shop-result-copy">
                    <strong>{store.name}</strong>
                    <span className="shop-area">{store.neighborhood}</span>
                    <span className="shop-tags">{store.styles.map(tag => <span key={tag}>{tag}</span>)}</span>
                  </span>
                  <span className="shop-selection" aria-hidden="true">{store.id === selected?.id ? '✓' : ''}</span>
                </button>
                {store.id === selected?.id && <StorePreview store={store} inline />}
              </li>
            ))}
          </ul>
        </div>
        <div className="explore-workspace">
          <StoreMap stores={matches} selectedId={selected?.id} onSelect={setSelectedId} />
          {selected && <StorePreview store={selected} />}
        </div>
      </main>
    </div>
  )
}
// [GenAI Use] LLM Response End
