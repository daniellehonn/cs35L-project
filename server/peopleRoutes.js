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
import { readSessionToken } from './session.js'

const MAX_SEARCH_LENGTH = 80
const MAX_USERNAME_LENGTH = 30

export function createPeopleRouter({ peopleRepository, profileRepository }) {
  const router = Router()

  router.get('/search', async (req, res) => {
    res.set('Cache-Control', 'no-store')
    try {
      const token = readSessionToken(req)
      const session = token ? await profileRepository.findSession(token) : null
      if (!session || session.expiresAt <= Date.now()) {
        return res.status(401).json({ error: 'Please sign in to search people.' })
      }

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
