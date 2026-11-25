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

function isTextWithinLimit(value, limit) {
  return typeof value === 'string' && Array.from(value).length <= limit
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

  router.put('/', async (req, res) => {
    res.set('Cache-Control', 'no-store')

    try {
      const session = await findActiveSession(req, profileRepository)
      if (!session) {
        return res.status(401).json({ error: 'Please sign in to continue.' })
      }

      const { displayName, username, bio, visibility, emailNotifications, area } = req.body ?? {}
      const cleanUsername = typeof username === 'string' ? username.trim() : ''
      if (!cleanUsername || !isTextWithinLimit(cleanUsername, 30)) {
        return res.status(400).json({ error: 'Please enter a valid username.' })
      }
      if (!isTextWithinLimit(displayName, 80) || !isTextWithinLimit(bio, 500) || !isTextWithinLimit(area, 100)) {
        return res.status(400).json({ error: 'Please check your profile details.' })
      }
      if (visibility !== 'public' && visibility !== 'friends') {
        return res.status(400).json({ error: 'Please choose a valid visibility setting.' })
      }
      if (typeof emailNotifications !== 'boolean') {
        return res.status(400).json({ error: 'Please choose a valid notification setting.' })
      }

      const settings = { displayName, username: cleanUsername, bio, visibility, emailNotifications, area }
      await profileRepository.saveSettings(session.userId, settings)
      return res.json({ email: session.email, ...settings })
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
