import { useEffect, useState } from 'react'
import StoreCard from '../components/StoreCard.jsx'
import { getStores } from '../api/stores.js'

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