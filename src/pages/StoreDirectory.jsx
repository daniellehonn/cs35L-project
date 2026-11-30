// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next" continues the Red prompt (TM-HOME-RED-001) in tests/home.spec.js. All TM-HOME prompt IDs are interconnected from that first big prompt in the session.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "The original directory, its StoreCard, and the shared sample catalog."
// [GenAI Use] Changes made/location: "The directory now imports the same records as the homepage and detail route."
// [GenAI Use] Reflection: LLM is updating imports. Read the other files for more on my reflection for these changes.
// [GenAI Use] Documentation -------
import { useEffect, useState } from 'react'
import StoreCard from '../components/StoreCard.jsx'
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Read the shared catalog in the store directory."
// [GenAI Use] LLM Response Start
import { getStores } from '../api/stores.js'
// [GenAI Use] LLM Response End

function StoreDirectory() {
  const [stores, setStores] = useState(null)
  const [error, setError] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState('All')

  useEffect(() => {
    let ignore = false
    getStores()
      .then((data) => { if (!ignore) setStores(data) })
      .catch((err) => { if (!ignore) setError(err.message) })
    return () => { ignore = true }
  }, [])

  if (error) return <p>Couldn't load stores: {error}</p>
  if (!stores) return <p>Loading stores…</p>

  const categories = ['All', ...getAllCategories(stores)]
  const visibleStores = filterStoresByCategory(stores, selectedCategory)

  return (
    <section>
      <h1>Store Directory</h1>

      {/* categories */} 
      <div role="group" aria-label="Filter by category">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setSelectedCategory(category)}
            aria-pressed={selectedCategory === category}
          >
            {category}
          </button>
        ))}
      </div>

      {/* stores based on categories */} 
      {visibleStores.length === 0 ? (
        <p>No stores found in this category.</p>
      ) : (
        <ul>
          {visibleStores.map((store) => (
            <StoreCard key={store.id} store={store} />
          ))}
        </ul>
      )}
    </section>
  )
} export default StoreDirectory

{/* helper functions to get categories  */} 
function getAllCategories(stores) {
  const categories = new Set()
  stores.forEach((store) => {
    store.categories.forEach((category) => categories.add(category))
  })
  return Array.from(categories).sort()
}

{/* helper functions to filter stores by category  */} 
export function filterStoresByCategory(stores, category) {
  if (category === 'All') return stores
  return stores.filter((store) => store.categories.includes(category))
}
