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
// [GenAI Use] Context: "server/session.js, server/profileDb.js, server/profile.test.js"
// [GenAI Use] Changes made/location: "The profile router uses findActiveSession inside requireSession and handles its own sign-in responses."
// [GenAI Use] Reflection: Profile already had requireSession, so keeping that wrapper made sense. It still handles caching & the sign-in message.
// [GenAI Use] Documentation -------

import express, { Router } from 'express'
import { AVATAR_TYPES, MAX_AVATAR_BYTES, matchesImageType } from './avatarImage.js'
import { parseSettings, profileResponse } from './profileSettings.js'
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
// [GenAI Use] Prompt: "Import the shared active session lookup for Profile."
// [GenAI Use] LLM Response Start
import { findActiveSession } from './session.js'
// [GenAI Use] LLM Response End

export function createProfileRouter(profileRepository) {
  const router = Router()

  async function requireSession(req, res, signInMessage) {
    res.set('Cache-Control', 'no-store')
    // [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
    // [GenAI Use] Prompt: "Use the shared lookup inside the profile router's requireSession."
    // [GenAI Use] LLM Response Start
    const session = await findActiveSession(req, profileRepository)
    if (session) return session
    // [GenAI Use] LLM Response End

    res.status(401).json({ error: signInMessage })
    return null
  }

  async function respondWithProfile(res, session, settings) {
    const avatarVersion = await profileRepository.findAvatarVersion(session.userId)
    return res.json(profileResponse(session, settings, avatarVersion))
  }

  router.get('/', async (req, res) => {
    try {
      const session = await requireSession(req, res, 'Please sign in to view your profile')
      if (!session) return

      const settings = await profileRepository.findSettings(session.userId)
      return respondWithProfile(res, session, settings)
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to load profile' })
    }
  })

  router.put('/', async (req, res) => {
    try {
      const session = await requireSession(req, res, 'Please sign in to continue.')
      if (!session) return

      const { settings, error } = parseSettings(req.body)
      if (error) return res.status(400).json({ error })

      await profileRepository.saveSettings(session.userId, settings)
      return respondWithProfile(res, session, settings)
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'That username is unavailable.' })
      }
      console.error(err)
      return res.status(500).json({ error: 'Something went wrong. Please try again.' })
    }
  })

  router.get('/avatar', async (req, res) => {
    try {
      const session = await requireSession(req, res, 'Please sign in to continue.')
      if (!session) return
      const avatar = await profileRepository.findAvatar(session.userId)
      if (!avatar) return res.status(404).json({ error: 'No profile picture' })
      res.set({ 'Content-Type': avatar.contentType, 'X-Content-Type-Options': 'nosniff' })
      return res.send(avatar.image)
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to load profile picture' })
    }
  })

  router.put('/avatar', express.raw({ type: () => true, limit: MAX_AVATAR_BYTES }), async (req, res) => {
    try {
      const session = await requireSession(req, res, 'Please sign in to continue.')
      if (!session) return
      const contentType = req.get('content-type')?.split(';')[0].trim().toLowerCase()
      if (!AVATAR_TYPES.includes(contentType)) {
        return res.status(415).json({ error: 'Please choose a PNG, JPEG, or WebP image.' })
      }
      if (!Buffer.isBuffer(req.body) || !matchesImageType(contentType, req.body)) {
        return res.status(400).json({ error: 'Please choose a PNG, JPEG, or WebP image.' })
      }
      await profileRepository.saveAvatar(session.userId, { contentType, image: req.body })
      return respondWithProfile(res, session, await profileRepository.findSettings(session.userId))
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to save profile picture' })
    }
  })

  router.delete('/avatar', async (req, res) => {
    try {
      const session = await requireSession(req, res, 'Please sign in to continue.')
      if (!session) return
      await profileRepository.deleteAvatar(session.userId)
      return respondWithProfile(res, session, await profileRepository.findSettings(session.userId))
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to remove profile picture' })
    }
  })

  router.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Please choose a picture under 1 MB.' })
    }
    return next(err)
  })

  return router
}
