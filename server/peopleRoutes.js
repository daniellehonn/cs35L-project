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
// [GenAI Use] Context: "server/session.js, server/profileDb.js, tests/full-stack.spec.js"
// [GenAI Use] Changes made/location: "The People search route uses findActiveSession before looking up matches."
// [GenAI Use] Reflection: People search still asks you to sign in. The route can just call the shared lookup now.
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
// [GenAI Use] Context: "server/profileRoutes.js, server/session.js, server/avatarImage.js, server/peopleDb.js,
//                      tests/full-stack.spec.js"
// [GenAI Use] Changes made/location: "Added the signed-in People search route and the public profile picture route."
// [GenAI Use] Reflection: This file defines the People routes. As I mentioned before, AI does a decent job of keeping
//                         the style of the existing code and making choices that make sense. These routes handle search
//                         and enforce a design decision I implied to the agent. Users must be signed in to search for
//                         people. That fits the Instagram-style design I had in mind.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
// [GenAI Use] Prompt: "Expose People search and public profile pictures."
// [GenAI Use] LLM Response Start
import { Router } from 'express'
import { AVATAR_TYPES } from './avatarImage.js'
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
// [GenAI Use] Prompt: "Import the shared active session lookup for People."
// [GenAI Use] LLM Response Start
import { findActiveSession } from './session.js'
// [GenAI Use] LLM Response End

const MAX_SEARCH_LENGTH = 80
const MAX_USERNAME_LENGTH = 30

export function createPeopleRouter({ peopleRepository, profileRepository }) {
  const router = Router()

  router.get('/search', async (req, res) => {
    res.set('Cache-Control', 'no-store')
    try {
      // [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
      // [GenAI Use] Prompt: "Use the shared lookup before searching for people."
      // [GenAI Use] LLM Response Start
      const session = await findActiveSession(req, profileRepository)
      if (!session) {
        return res.status(401).json({ error: 'Please sign in to search people.' })
      }
      // [GenAI Use] LLM Response End

      const { q = '' } = req.query
      if (typeof q !== 'string') {
        return res.status(400).json({ error: 'Enter a single search term.' })
      }
      const query = q.trim().replace(/^@/, '').trim()
      if ([...query].length > MAX_SEARCH_LENGTH) {
        return res.status(400).json({ error: 'Search terms must be 80 characters or fewer.' })
      }
      if (!query) return res.json([])

      const matches = await peopleRepository.search(query)
      return res.json(matches.map(({ username, displayName, bio, hasAvatar }) => ({
        username,
        displayName,
        bio,
        avatarUrl: hasAvatar ? `/api/people/avatar?${new URLSearchParams({ username })}` : null,
      })))
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to search people.' })
    }
  })

  router.get('/avatar', async (req, res) => {
    const { username } = req.query
    if (typeof username !== 'string' || !username.trim() || [...username].length > MAX_USERNAME_LENGTH) {
      return res.status(404).json({ error: 'No profile picture' })
    }

    try {
      const avatar = await peopleRepository.findAvatar(username)
      if (!AVATAR_TYPES.includes(avatar?.contentType)) {
        return res.status(404).json({ error: 'No profile picture' })
      }
      res.set({
        'Content-Type': avatar.contentType,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-cache',
      })
      return res.send(avatar.image)
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to load profile picture' })
    }
  })

  return router
}
// [GenAI Use] LLM Response End
