// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
// [GenAI Use] Prompt (first message):
// Read AGENTS.md. Follow test driven generation practices
//
// Goal: Add friends, followers, social feed, user search bar features
//
// we will do this on on branch called something along the lines of feature: user-to-user interactions
//
// Some User stories to start:
//
// As a influencer, I want to have people to follow me, so that they can see my reviews in a social feed.
//
// As a review reading shopper, I want to be able to click on a profile from a review if it is public, so that I can see the users profile and reviews
//
// As a friends-only user, I want when people follow me I have to follow them back, so that only friends (2 users following each other) can see my reviews. (otherwise reviews posted by friends-only accounts are Anonymous User.
//
// create more user stories applicable. we can refine them together.
//
// create good acceptance criteria.
//
// only technical details I want are to use searching the MySQL database in some way/shape to be included in this feature.
//
// Ensure your frontend, backend, & tests match the style of existing features in the repository.
//
// [GenAI Use] Prompt (follow-up):
// partial is fine. Imagine similar to Instagram. User, pfp, and bio public all other details are friends only
//
// Make 2 feeds. Discover which will show latest reviews & following which will show following reviews
//
// [GenAI Use] Follow-up to the follow-up: "Green slice next"
// [GenAI Use] Model & effort: "GPT-6.2 Sol (Codex). Reasoning effort: High"
// [GenAI Use] Context: "src/components/SiteLayout.jsx, src/pages/People.jsx, tests/site.spec.js"
// [GenAI Use] Changes made/location: "Registered the People page in the React router."
// [GenAI Use] Reflection: Added the People path to React Router. My original clean React Router code from like week 4
//                         or 6 still survives. That was truly something I remembered how to do from a project I never
//                         finished.
// [GenAI Use] Documentation -------

import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/authContext.js'
import SiteLayout from './components/SiteLayout.jsx'
import Home from './pages/Home'
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
// [GenAI Use] Prompt: "Import the People search page."
// [GenAI Use] LLM Response Start
import People from './pages/People.jsx'
// [GenAI Use] LLM Response End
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
        {/* [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
            [GenAI Use] Prompt: "Register the People page."
            [GenAI Use] LLM Response Start */}
        <Route path="/people" element={<People />} />
        {/* [GenAI Use] LLM Response End */}
        <Route path="/signup" element={<GuestOnly><SignUp /></GuestOnly>} />
        <Route path="/profile" element={<UserProfile />} />
      </Route>
    </Routes>
  )
}

export default App
