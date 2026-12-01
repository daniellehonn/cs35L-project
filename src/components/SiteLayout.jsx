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
