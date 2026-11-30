// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next" continues the Red prompt (TM-HOME-RED-001) in tests/home.spec.js. All TM-HOME prompt IDs are interconnected from that first big prompt in the session.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Unavailable."
// [GenAI Use] Context: "src/pages/StoreDirectory.jsx and src/api/stores.js."
// [GenAI Use] Changes made/location: "Updated the store catalog import for the existing detail route."
// [GenAI Use] Reflection: LLM is updating imports. Read the other files for more on my reflection for these changes.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Look up store details in the shared frontend catalog."
// [GenAI Use] LLM Response Start
import { sampleStores } from '../api/stores.js'
// [GenAI Use] LLM Response End
import { Link, useParams } from 'react-router-dom'
import './StoreDetails.css'

export default function StoreDetails() {
  const { storeId } = useParams()
  const store = sampleStores.find((entry) => String(entry.id) === storeId)

  if (!store) {
    return (
      <main>
        <h1>Store not found</h1>
        <Link to="/stores">Back to the directory</Link>
      </main>
    )
  }

  return (
    <main className="store-details">
      <Link to="/stores">← All stores</Link>

      <article className="store-details__panel">
        <header>
          <h1>{store.name}</h1>
          <p className="store-details__location">{store.location}</p>
          <ul className="store-details__tags" aria-label="Categories">
            {store.categories.map((category) => <li key={category}>{category}</li>)}
          </ul>
        </header>

        <div className="store-details__info">
          <section>
            <h2>Hours</h2>
            <p>{store.hours}</p>
          </section>
          {store.phone && (
            <section>
              <h2>Contact</h2>
              <a href={`tel:${store.phone.replace(/\D/g, '')}`}>{store.phone}</a>
            </section>
          )}
        </div>

        <section id="store-reviews" className="store-details__reviews">
          <h2>Reviews</h2>
          <p>No reviews yet.</p>
        </section>
      </article>
    </main>
  )
}
