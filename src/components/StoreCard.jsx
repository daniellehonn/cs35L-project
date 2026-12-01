import { Link } from 'react-router-dom'
import StoreSwatch from './StoreSwatch.jsx'
import './StoreCard.css'

function StoreCard({ store }) {
  const tags = store.styles.length > 0 ? store.styles : store.categories
  return (
    <li>
      <Link className="store-card" to={`/stores/${store.id}`}>
        <StoreSwatch store={store} className="store-card-swatch" />
        <span className="store-card-copy">
          <strong>{store.name}</strong>
          <span className="store-card-area">{store.neighborhood}{store.location && ` · ${store.location}`}</span>
          <span className="store-card-hours">{store.hours ?? 'Hours not listed'}</span>
          <span className="shop-tags">{tags.slice(0, 4).map(tag => <span key={tag}>{tag}</span>)}</span>
        </span>
      </Link>
    </li>
  )
}

export default StoreCard
