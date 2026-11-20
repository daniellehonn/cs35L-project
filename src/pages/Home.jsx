import { Link } from 'react-router-dom'

function Home() {
  return (
    <div>
      <h1>placeholder homepage</h1>
      <Link to="/signup">
        <button type="button">Sign Up</button>
      </Link>
      <br></br>
      <Link to="/profile">
        <button type="button">Profile Settings</button>
      </Link>
      <br></br>
      <Link to="/stores">
        <button type="button">Stores</button>
      </Link>
    </div>
  )
}

export default Home
