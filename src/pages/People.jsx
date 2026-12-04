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
// [GenAI Use] Model & effort: "Unavailable"
// [GenAI Use] Context: "src/pages/StoreDirectory.jsx, src/components/Avatar.jsx, src/auth/AuthProvider.jsx,
//                      src/api/people.js, tests/site.spec.js, tests/full-stack.spec.js"
// [GenAI Use] Changes made/location: "Added the People page, search field, and results for username, public display
//                                    name, avatar, and bio."
// [GenAI Use] Reflection: This file handles the frontend side of search. Good separation of concerns. The input handler
//                         updates the query, and the effect runs the search when it changes.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
// [GenAI Use] Prompt: "Add the People search page and its results."
// [GenAI Use] LLM Response Start
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchPeople } from '../api/people.js'
import { useAuth } from '../auth/authContext.js'
import Avatar from '../components/Avatar.jsx'
import './People.css'

function PeopleSearch() {
  const [query, setQuery] = useState('')
  const [response, setResponse] = useState(null)
  const term = query.trim()
  const hasQuery = Boolean(term && term !== '@')
  const current = response?.term === term ? response : null
  const matches = current?.matches ?? []
  const error = current?.error

  useEffect(() => {
    if (!hasQuery) return

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const matches = await searchPeople(term, controller.signal)
        if (!controller.signal.aborted) setResponse({ term, matches })
      } catch (error) {
        if (!controller.signal.aborted) setResponse({ term, error: error.message })
      }
    }, 200)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [term, hasQuery])

  return (
    <>
      <div className="directory-controls">
        <label className="explore-search">
          <span className="explore-search-icon" aria-hidden="true" />
          <span className="sr-only">Search people</span>
          <input type="search" placeholder="Search by username or display name" value={query}
            onChange={event => setQuery(event.target.value)} />
        </label>
      </div>

      {error ? <p className="directory-count" role="alert">{error}</p> : (
        <p className="directory-count" role="status">
          {!hasQuery ? 'Enter a username or display name.'
            : !current ? 'Searching people.'
            : matches.length === 0 ? 'No users found.'
            : `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`}
        </p>
      )}

      {matches.length > 0 && (
        <ul className="people-results" aria-label="People results">
          {matches.map(person => (
            <li className="people-result" key={person.username}>
              <Avatar user={person} />
              <div>
                <strong>@{person.username}</strong>
                {person.displayName && <p>{person.displayName}</p>}
                {person.bio && <p className="people-bio">{person.bio}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default function People() {
  const { user } = useAuth()

  return (
    <main className="directory-page">
      <header className="directory-header">
        <h1>People</h1>
      </header>
      {user === undefined ? <p role="status">Loading account.</p>
        : user ? <PeopleSearch />
        : <p><Link to="/signup">Sign in to search people</Link></p>}
    </main>
  )
}
// [GenAI Use] LLM Response End
