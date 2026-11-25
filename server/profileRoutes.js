import { Router } from 'express'

const defaultSettings = {
  displayName: '',
  username: '',
  bio: '',
  visibility: 'public',
  emailNotifications: false,
  area: '',
}

async function findActiveSession(req, profileRepository) {
  const token = req.get('cookie')?.match(/(?:^|;\s*)access_token=([a-f0-9]{64})(?=;|$)/)?.[1]
  if (!token) return null

  const session = await profileRepository.findSession(token)
  return session && session.expiresAt > Date.now() ? session : null
}

export function createProfileRouter(profileRepository) {
  const router = Router()

  router.get('/', async (req, res) => {
    res.set('Cache-Control', 'no-store')

    try {
      const session = await findActiveSession(req, profileRepository)
      if (!session) {
        return res.status(401).json({ error: 'Please sign in to view your profile' })
      }

      // Load saved settings, if they exist
      const settings = await profileRepository.findSettings(session.userId)
      return res.json({ email: session.email, ...(settings ?? defaultSettings) })
    } catch (err) {
      console.error(err)
      return res.status(500).json({ error: 'Unable to load profile' })
    }
  })

  return router
}
