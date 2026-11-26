import { describe, it, expect } from 'vitest'
import { filterStoresByCategory } from './StoreDirectory.jsx'

const stores = [
  { id: 1, name: 'Brandy Melville', categories: ['Basics'] },
  { id: 2, name: 'Second Street', categories: ['Vintage', 'Secondhand'] },
  { id: 3, name: 'Hollister', categories: ['Basics', 'Casual'] },
]

describe ('filterStoresByCategory', () => {
    it('returns only stores with the selected category', () => {
        expect(filterStoresByCategory(stores, 'Basics')).toEqual([stores[0], stores[2]])
        expect(filterStoresByCategory(stores, 'Vintage')).toEqual([stores[1]])
         expect(filterStoresByCategory(stores, 'Acubi')).toEqual([])
    })
})
