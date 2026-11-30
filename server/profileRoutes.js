import express, { Router } from 'express'
import { AVATAR_TYPES, MAX_AVATAR_BYTES, matchesImageType } from './avatarImage.js'
import { parseSettings, profileResponse } from './profileSettings.js'
import { readSessionToken } from './session.js'

export function createProfileRouter(profileRepository) {
  const router = Router()

  async function requireSession(req, res, signInMessage) {
    res.set('Cache-Control', 'no-store')
    const token = readSessionToken(req)
    const session = token ? await profileRepository.findSession(token) : null
    if (session && session.expiresAt > Date.now()) return session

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
