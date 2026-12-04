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
// [GenAI Use] Context: "src/App.jsx, src/auth/authContext.js, tests/site.spec.js"
// [GenAI Use] Changes made/location: "Added People to SiteHeader navigation for signed-in users."
// [GenAI Use] Reflection: This file adds a link to People in the header. Not much to comment on here, since this was a
//                         design choice from my prompt.
// [GenAI Use] Documentation -------

import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import Avatar from './Avatar.jsx'
import './SiteLayout.css'

function SiteHeader() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const menuButton = useRef(null)

  function closeOnEscape(event) {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      menuButton.current.focus()
    }
  }

  return (
    <header className="site-header" onKeyDown={closeOnEscape}>
      <Link className="site-brand" to="/" aria-label="ThreadMap home">
        <span className="site-brand-mark" aria-hidden="true">✧</span>
        <span>THREAD<b>MAP</b></span>
      </Link>
      <button type="button" ref={menuButton} className="site-menu-button"
        aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>Menu</button>
      <nav id="site-nav" aria-label="Main navigation" data-open={open} onClick={() => setOpen(false)}>
        <NavLink to="/" end>Explore</NavLink>
        <NavLink to="/stores" end>Directory</NavLink>
        {/* [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
            [GenAI Use] Prompt: "Link to People from the signed-in navigation."
            [GenAI Use] LLM Response Start */}
        {user && <NavLink to="/people" end>People</NavLink>}
        {/* [GenAI Use] LLM Response End */}
        {user === null && <NavLink className="site-account" to="/signup">Sign up / Log in</NavLink>}
        {user && (
          <NavLink className="site-avatar-link" to="/profile" aria-label="Profile settings" title="Profile settings">
            <Avatar user={user} />
          </NavLink>
        )}
      </nav>
    </header>
  )
}

export default function SiteLayout() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="site-page">
      <SiteHeader />
      <Outlet />
    </div>
  )
}
