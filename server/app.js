import express from 'express'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { pool } from './db.js'
import { mysqlProfileRepository } from './profileDb.js'
import { createProfileRouter } from './profileRoutes.js'
import { readSessionToken } from './session.js'
import { createRatingsRouter } from './ratingsRoutes.js'

const scryptAsync = promisify(scrypt)
const SESSION_DAYS = 7
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
}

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
    ...COOKIE_OPTIONS,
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

export function createApp({ profileRepository = mysqlProfileRepository } = {}) {
  const app = express()
  app.disable('x-powered-by')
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

  app.post('/api/logout', async (req, res) => {
    try {
      const token = readSessionToken(req)
      if (token) await pool.execute('DELETE FROM sessions WHERE token = ?', [token])
      res.clearCookie('access_token', COOKIE_OPTIONS)
      res.json({ ok: true })
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Something went wrong' })
    }
  })

  app.use('/api/profile', createProfileRouter(profileRepository))
  app.use('/api/stores', createRatingsRouter())

  return app
}
