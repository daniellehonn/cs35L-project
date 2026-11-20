import StoreCard from '../components/StoreCard.jsx'

// Sample data for building the UI. Later this gets replaced by a Supabase fetch.
export const sampleStores = [
  {
    id: 1,
    name: 'Bruin Books',
    categories: ['Books', 'Stationery'],
    location: 'Floor 1, Unit 104',
    hours: '9am - 8pm',
    phone: '(310) 555-0101',
  },
  {
    id: 2,
    name: 'Westwood Coffee Co.',
    categories: ['Food & Drink', 'Cafe'],
    location: 'Floor 1, Unit 110',
    hours: '7am - 6pm',
    phone: '(310) 555-0142',
  },
  {
    id: 3,
    name: 'Pixel Electronics',
    categories: ['Electronics'],
    location: 'Floor 2, Unit 201',
    hours: '10am - 9pm',
    phone: '(310) 555-0177',
  },
  {
    id: 4,
    name: 'Threadline Apparel',
    categories: ['Clothing'],
    location: 'Floor 2, Unit 215',
    hours: '10am - 9pm',
    phone: '(310) 555-0123',
  },
  {
    id: 5,
    name: 'Green Leaf Market',
    categories: ['Grocery', 'Food & Drink'],
    location: 'Floor 1, Unit 120',
    hours: '8am - 10pm',
    phone: '(310) 555-0190',
  },
  {
    id: 6,
    name: 'Sole Search Shoes',
    categories: ['Clothing', 'Shoes'],
    location: 'Floor 2, Unit 222',
    hours: '10am - 8pm',
    phone: '(310) 555-0158',
  },
]

function StoreDirectory() {
  return (
    <section>
      <h1>Store Directory</h1>
      <ul>
        {sampleStores.map((store) => (
          <StoreCard key={store.id} store={store} />
        ))}
      </ul>
    </section>
  )
} export default StoreDirectory
