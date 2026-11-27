import { Link, useParams } from 'react-router-dom'
import { sampleStores } from '../api/stores.js'
import StoreRating from '../components/StoreRating.jsx'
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

        <StoreRating storeId={store.id} />

        <section id="store-reviews" className="store-details__reviews">
          <h2>Reviews</h2>
          <p>No reviews yet.</p>
        </section>
      </article>
    </main>
  )
}
