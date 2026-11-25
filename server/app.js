import express from 'express'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { pool } from './db.js'

const scryptAsync = promisify(scrypt)
const SESSION_DAYS = 7

// Stored as "salt:hash", both hex.
const hashPassword = async (password) => {
  const salt = randomBytes(16).toString('hex')
  const hash = await scryptAsync(password, salt, 64)
  return `${salt}:${hash.toString('hex')}`
}

const verifyPassword = async (password, stored) => {
  const [salt, hash] = stored.split(':')
  const candidate = await scryptAsync(password, salt, 64)
  return timingSafeEqual(candidate, Buffer.from(hash, 'hex'))
}

const startSession = async (res, user) => {
  const token = randomBytes(32).toString('hex')
  await pool.execute(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, NOW() + INTERVAL ? DAY)',
    [token, user.id, SESSION_DAYS],
  )
  res.cookie('access_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  })
  res.json({ email: user.email })
}

const readCredentials = (req, res) => {
  const { email, password } = req.body ?? {}
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' })
    return null
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters' })
    return null
  }
  return { email: email.trim().toLowerCase(), password }
}

const defaultSettings = {
  displayName: '',
  username: '',
  bio: '',
  visibility: 'public',
  emailNotifications: false,
  area: '',
}

const mysqlProfileRepository = {
  async findSession(token) {
    const [rows] = await pool.execute(
      `SELECT s.user_id AS userId, u.email,
              UNIX_TIMESTAMP(s.expires_at) * 1000 AS expiresAt
       FROM sessions AS s
       JOIN users AS u ON u.id = s.user_id
       WHERE s.token = ?`,
      [token],
    )
    return rows[0] ?? null
  },

  async findSettings(userId) {
    const [rows] = await pool.execute(
      `SELECT display_name AS displayName, COALESCE(username, '') AS username,
              bio, visibility, email_notifications AS emailNotifications, area
       FROM user_profiles WHERE user_id = ?`,
      [userId],
    )
    const settings = rows[0]
    if (!settings) return null
    return { ...settings, emailNotifications: Boolean(settings.emailNotifications) }
  },
}

export function createApp({ profileRepository = mysqlProfileRepository } = {}) {
  const app = express()
  app.use(express.json())

  app.post('/api/signup', async (req, res) => {
    const creds = readCredentials(req, res)
    if (!creds) return
    try {
      const [result] = await pool.execute(
        'INSERT INTO users (email, password_hash) VALUES (?, ?)',
        [creds.email, await hashPassword(creds.password)],
      )
      await startSession(res, { id: result.insertId, email: creds.email })
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'User already registered' })
      }
      console.error(err)
      res.status(500).json({ error: 'Something went wrong' })
    }
  })

  app.post('/api/login', async (req, res) => {
    const creds = readCredentials(req, res)
    if (!creds) return
    try {
      const [rows] = await pool.execute(
        'SELECT id, email, password_hash FROM users WHERE email = ?',
        [creds.email],
      )
      const user = rows[0]
      if (!user || !(await verifyPassword(creds.password, user.password_hash))) {
        return res.status(401).json({ error: 'Invalid login credentials' })
      }
      await startSession(res, user)
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Something went wrong' })
    }
  })

  app.get('/api/profile', async (req, res) => {
    res.set('Cache-Control', 'no-store')
    const token = req.get('cookie')?.match(/(?:^|;\s*)access_token=([a-f0-9]{64})(?=;|$)/)?.[1]

    try {
      const session = token ? await profileRepository.findSession(token) : null
      if (!session || !(session.expiresAt > Date.now())) {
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

  return app
}
