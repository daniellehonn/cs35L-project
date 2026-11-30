// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next" continues the Red prompt (TM-HOME-RED-001) in tests/home.spec.js. All TM-HOME prompt IDs are interconnected from that first big prompt in the session.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "The original directory, its StoreCard, and the shared sample catalog."
// [GenAI Use] Changes made/location: "The directory now imports the same records as the homepage and detail route."
// [GenAI Use] Reflection: LLM is updating imports. Read the other files for more on my reflection for these changes.
// [GenAI Use] Documentation -------
import { useMemo, useState } from 'react'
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
        <label className="explore-search">
          <span className="explore-search-icon" aria-hidden="true" />
          <span className="sr-only">Search stores or styles</span>
          <input type="search" placeholder="Search stores, styles, or neighborhoods" value={query}
            onChange={event => search(event.target.value)} />
        </label>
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
