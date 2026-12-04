// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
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
// [GenAI Use] Follow-up to the follow-up to the follow-up: "final part refactor"
// [GenAI Use] Model switch: "GPT-6.2 Sol (Codex) to GPT-6.2 Astra (Codex)"
// [GenAI Use] Prompt: "anything else that could be refactored for this feature branch before i merge to main?"
// [GenAI Use] Selected text:
// The one thing I’d add before merging is a privacy assertion. The MySQL test creates a Friends-only user with a blank
// display name. Give that user a distinctive display name, then verify that searching by username returns the account
// with displayName: null and searching by the private display name returns no match. The SQL already implements both
// rules, but the current test would still pass if either rule broke. full-stack.spec.js · peopleDb.js
//
// Two optional refactors stood out:
// - Shared search field. Home, Store Directory, and People repeat the same label, icon, and input markup. This is the
// smallest cleanup I’d consider now. Each page can pass its own label, placeholder, value, and change handler.
// - Shared session lookup. People, Profile, and Reviews each read the cookie, look up the session, and check its
// expiration. I’d extract that logic into server/session.js when you add the follow endpoint. Each route can keep its
// own sign-in message.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "src/components/SearchField.jsx, src/pages/People.jsx, tests/site.spec.js, tests/full-stack.spec.js"
// [GenAI Use] Changes made/location: "PeopleSearch uses SearchField to update the query consumed by the debounced search."
// [GenAI Use] Reflection: Astra 6.2 found a lot more to refactor (and also consumed more tokens lol).
//                         People borrows the search box now & still handles its own requests.
// [GenAI Use] Documentation -------

// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-001"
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
// [GenAI Use] Follow-up to the follow-up to the follow-up: "final part refactor"
// [GenAI Use] Model & effort: "GPT-6.2 Sol (Codex). Reasoning effort: High"
// [GenAI Use] Context: "src/pages/People.jsx, tests/site.spec.js, tests/full-stack.spec.js"
// [GenAI Use] Changes made/location: "Made the search status conditions explicit in PeopleSearch and
//                                    gave the current response a descriptive name."
// [GenAI Use] Reflection: This was tiny. The current response got a clearer name & the status messages moved out of the JSX.
//                         I wondered if the long chat was affecting the review, so I switched models for refactor 002.
// [GenAI Use] Documentation -------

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
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
// [GenAI Use] Prompt: "Import the shared search field for People."
// [GenAI Use] LLM Response Start
import SearchField from '../components/SearchField.jsx'
// [GenAI Use] LLM Response End
import './People.css'

function PeopleSearch() {
  const [query, setQuery] = useState('')
  const [response, setResponse] = useState(null)
  const term = query.trim()
  // [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-001"
  // [GenAI Use] Prompt: "Make the People search status conditions explicit."
  // [GenAI Use] LLM Response Start
  const hasQuery = term !== '' && term !== '@'
  const currentResponse = response?.term === term ? response : null
  const matches = currentResponse?.matches ?? []
  const error = currentResponse?.error

  let statusMessage
  if (!hasQuery) {
    statusMessage = 'Enter a username or display name.'
  } else if (!currentResponse) {
    statusMessage = 'Searching people.'
  } else if (matches.length === 0) {
    statusMessage = 'No users found.'
  } else {
    statusMessage = `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`
  }
  // [GenAI Use] LLM Response End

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
        {/* [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
            [GenAI Use] Prompt: "Use the shared field with the existing People search query."
            [GenAI Use] LLM Response Start */}
        <SearchField
          label="Search people"
          placeholder="Search by username or display name"
          value={query}
          onValueChange={setQuery}
        />
        {/* [GenAI Use] LLM Response End */}
      </div>

      {/* [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-001"
          [GenAI Use] Prompt: "Render the computed People search status."
          [GenAI Use] LLM Response Start */}
      {error ? <p className="directory-count" role="alert">{error}</p> : (
        <p className="directory-count" role="status">{statusMessage}</p>
      )}
      {/* [GenAI Use] LLM Response End */}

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
