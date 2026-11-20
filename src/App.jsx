import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import SignUp from './pages/SignUp'
import UserProfile from './pages/UserProfile'
import './App.css'
import StoreDirectory from './pages/StoreDirectory.jsx'
import StoreDetails from './pages/StoreDetails.jsx'

function App() {
  return (
    <Routes>
      <Route path="/stores" element={<StoreDirectory />} />
      <Route path="/stores/:storeId" element={<StoreDetails />} />
      <Route path="/" element={<Home />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/profile" element={<UserProfile />} />
    </Routes>
  )
}

export default App
