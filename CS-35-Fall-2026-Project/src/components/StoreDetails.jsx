import { Link, useParams } from 'react-router-dom'
import { sampleStores } from './StoreDirectory.jsx'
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
    <main>
      <Link to="/stores">← Back to the directory</Link>
      <h1>{store.name}</h1>
      <p>{store.categories.join(' · ')}</p>

      <h2>Location</h2>
      <p>{store.location}</p>

      <h2>Hours</h2>
      <p>{store.hours}</p>

      <h2>Phone</h2>
      <p>{store.phone}</p>
    </main>
  )
}
