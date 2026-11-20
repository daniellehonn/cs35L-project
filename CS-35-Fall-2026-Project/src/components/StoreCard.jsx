// Displays a single store
import { Link } from 'react-router-dom'
import './components.css'

function StoreCard({ store }) {
  return (
    <li className="card-container">
        <div className="card-image" aria-hidden="true"></div>
        <div className="card-info">
        <h2>
          <Link to={`/stores/${store.id}`}>{store.name}</Link>
        </h2>
          <p>{store.location}</p>
          <p>Hours: {store.hours}</p>
          <p>Phone: {store.phone}</p>
          <ul className="card-tags">
            {store.categories.map((category) => (
              <li key={category} className="card-tag">{category}</li>
            ))}
          </ul>
        </div>
    </li>
  )
} export default StoreCard
