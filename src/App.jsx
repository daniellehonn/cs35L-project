import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/authContext.js'
import SiteLayout from './components/SiteLayout.jsx'
import Home from './pages/Home'
import SignUp from './pages/SignUp'
import UserProfile from './pages/UserProfile'
import StoreDirectory from './pages/StoreDirectory.jsx'
import StoreDetails from './pages/StoreDetails.jsx'

function GuestOnly({ children }) {
  const { user } = useAuth()
  if (user === undefined) return null
  return user ? <Navigate to="/" replace /> : children
}

function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/stores" element={<StoreDirectory />} />
        <Route path="/stores/:storeId" element={<StoreDetails />} />
        <Route path="/signup" element={<GuestOnly><SignUp /></GuestOnly>} />
        <Route path="/profile" element={<UserProfile />} />
      </Route>
    </Routes>
  )
}

export default App
