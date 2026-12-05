// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "RATINGS-UI-001"
// [GenAI Use] Prompt: "can you guide me through a thorough understanding of how to implement the ratings function" (recorded excerpt. Full sequence: Unavailable.)
// [GenAI Use] Model & effort: "Claude Opus 5.5. Reasoning effort: Unavailable."
// [GenAI Use] Context: "ThreadMap store ratings. Exact file context: Unavailable."
// [GenAI Use] Changes made/location: "Ratings component import and render for the selected store."
// [GenAI Use] Reflection: I learned that passing store.id into StoreRating lets one reusable component load ratings for whichever store the details page is displaying.
// [GenAI Use] Documentation -------

// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next" continues the Red prompt (TM-HOME-RED-001) in tests/home.spec.js. All TM-HOME prompt IDs are interconnected from that first big prompt in the session.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "src/pages/StoreDirectory.jsx and src/api/stores.js."
// [GenAI Use] Changes made/location: "Updated the store catalog import for the existing detail route."
// [GenAI Use] Reflection: LLM is updating imports. Read the other files for more on my reflection for these changes.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Look up store details in the shared frontend catalog."
// [GenAI Use] LLM Response Start
import { getStore } from '../api/stores.js'
// [GenAI Use] LLM Response End
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
// [GenAI Use] Prompt ID: "RATINGS-UI-001"
// [GenAI Use] LLM Response Start
import StoreRating from '../components/StoreRating.jsx'
// [GenAI Use] LLM Response End
import StoreSwatch from '../components/StoreSwatch.jsx'
import StoreReviews from '../components/StoreReviews.jsx'
import './StoreDetails.css'

export default function StoreDetails() {
  const { storeId } = useParams()
  const [result, setResult] = useState({ storeId: null, store: null, error: null })

  useEffect(() => {
    let ignore = false
    getStore(storeId)
      .then((store) => { if (!ignore) setResult({ storeId, store, error: null }) })
      .catch((err) => { if (!ignore) setResult({ storeId, store: null, error: err.message }) })
    return () => { ignore = true }
  }, [storeId])

  if (result.storeId !== storeId) {
    return <main className="store-details"><p role="status">Loading store…</p></main>
  }
  if (result.error) {
    return <main className="store-details"><p role="alert">Couldn't load this store: {result.error}</p></main>
  }

  const { store } = result
  if (!store) {
    return (
      <main className="store-details">
        <article className="store-details__panel">
          <h1>Store not found</h1>
          <Link to="/stores">Back to the directory</Link>
        </article>
      </main>
    )
  }

  return (
    <main className="store-details">
      <Link className="store-details__back" to="/stores">← All stores</Link>

      <article className="store-details__panel">
        <header className="store-details__header">
          <StoreSwatch store={store} className="store-details__swatch" />
          <div>
            <p className="explore-eyebrow">{store.neighborhood}</p>
            <h1>{store.name}</h1>
            <p className="store-details__location">{store.location}</p>
            <ul className="store-details__tags shop-tags" aria-label="Categories">
              {[...new Set([...store.categories, ...store.styles])].map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          </div>
        </header>

        <div className="store-details__info">
          <section>
            <h2>Hours</h2>
            <p>{store.hours ?? 'Not listed'}</p>
          </section>
          {store.phone && (
            <section>
              <h2>Contact</h2>
              <a href={`tel:${store.phone.replace(/\D/g, '')}`}>{store.phone}</a>
            </section>
          )}
          {store.website && (
            <section>
              <h2>Online</h2>
              <a href={store.website} target="_blank" rel="noreferrer">Website</a>
            </section>
          )}
        </div>

{/*
  [GenAI Use] Prompt ID: "RATINGS-UI-001"
  [GenAI Use] LLM Response Start
*/}
        <StoreRating storeId={store.id} />
{/*
  [GenAI Use] LLM Response End
*/}

        <section id="store-reviews" className="store-details__reviews">
          <h2>Reviews</h2>
          <StoreReviews storeId={store.id} />
        </section>
      </article>
    </main>
  )
}
