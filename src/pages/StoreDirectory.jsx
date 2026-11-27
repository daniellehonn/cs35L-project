// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next"
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Unavailable."
// [GenAI Use] Context: "The original directory, its StoreCard, and the shared sample catalog."
// [GenAI Use] Changes made/location: "The directory now imports the same records as the homepage and detail route."
// [GenAI Use] Reflection: Waiting for Reflection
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

  useEffect(() => {
    let ignore = false
    getStores()
      .then((data) => { if (!ignore) setStores(data) })
      .catch((err) => { if (!ignore) setError(err.message) })
    return () => { ignore = true }
  }, [])

  if (error) return <p>Couldn't load stores: {error}</p>
  if (!stores) return <p>Loading stores…</p>

  return (
    <section>
      <h1>Store Directory</h1>
      <ul>
        {stores.map((store) => (
          <StoreCard key={store.id} store={store} />
        ))}
      </ul>
    </section>
  )
}

export default StoreDirectory
