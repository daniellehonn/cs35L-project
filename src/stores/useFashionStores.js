import { useEffect, useState } from 'react'
import { getStores } from '../api/stores.js'
import { isFashionStore } from './storeFilters.js'

export function useFashionStores() {
  const [stores, setStores] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    getStores()
      .then(data => { if (!ignore) setStores((data ?? []).filter(isFashionStore)) })
      .catch(err => { if (!ignore) setError(err.message) })
    return () => { ignore = true }
  }, [])

  return { stores, error }
}
