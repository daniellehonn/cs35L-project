export const ALL_STORES = 'All stores'
export const DEPARTMENTS = ['Clothing', 'Accessories', 'Vintage']

export const isFashionStore = store => store.categories.some(tag => DEPARTMENTS.includes(tag))

export const categoryOptions = stores =>
  [ALL_STORES, ...new Set([...DEPARTMENTS, ...stores.flatMap(store => store.categories)])]

export function filterStores(stores, query, category) {
  const searchText = query.trim().toLowerCase()
  return stores.filter(store => {
    if (category !== ALL_STORES && !store.categories.includes(category)) return false
    const searchFields = [store.name, store.neighborhood, ...store.categories, ...store.styles]
    return searchFields.some(field => field.toLowerCase().includes(searchText))
  })
}
