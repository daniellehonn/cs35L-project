import { useEffect, useState } from 'react'
import StoreCard from '../components/StoreCard.jsx'
import { getStores } from '../api/stores.js'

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