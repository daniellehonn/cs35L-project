import { Router } from 'express'
import { parseSettings, profileResponse } from './profileSettings.js'

export function createProfileRouter(profileRepository) {
  const router = Router()

  async function requireSession(req, res, signInMessage) {
    res.set('Cache-Control', 'no-store')
    const token = req.get('cookie')?.match(/(?:^|;\s*)access_token=([a-f0-9]{64})(?=;|$)/)?.[1]
    const session = token ? await profileRepository.findSession(token) : null
    if (session && session.expiresAt > Date.now()) return session

    res.status(401).json({ error: signInMessage })
    return null
  }

  router.get('/', async (req, res) => {
    try {
      const session = await requireSession(req, res, 'Please sign in to view your profile')
      if (!session) return

      const settings = await profileRepository.findSettings(session.userId)
      return res.json(profileResponse(session, settings))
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
      return res.json(profileResponse(session, settings))
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'That username is unavailable.' })
      }
      console.error(err)
      return res.status(500).json({ error: 'Something went wrong. Please try again.' })
    }
  })

  return router
}
