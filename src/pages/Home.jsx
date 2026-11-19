import { Link } from 'react-router-dom'

function Home() {
  return (
    <div>
      <h1>placeholder homepage</h1>
      <Link to="/signup">
        <button type="button">Sign Up</button>
      </Link>
      <p><Link to="/profile">Profile settings</Link></p>
    </div>
  )
}

export default Home
