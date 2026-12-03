import express from 'express'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { pool } from './db.js'
import { mysqlProfileRepository } from './profileDb.js'
import { createProfileRouter } from './profileRoutes.js'
import { parseAccountDetails } from './profileSettings.js'
import { createRatingsRouter } from './ratingsRoutes.js'
import { readSessionToken } from './session.js'
import { mysqlReviewRepository } from './reviewDb.js'
import { createReviewRouter } from './reviewRoutes.js'
import { mysqlStoreRepository } from './storeDb.js'
import { createStoreRouter } from './storeRoutes.js'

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

const createSession = async (db, userId) => {
  const token = randomBytes(32).toString('hex')
  await db.execute(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, NOW() + INTERVAL ? DAY)',
    [token, userId, SESSION_DAYS],
  )
  return token
}

const sendSession = (res, token, email) => {
  res.cookie('access_token', token, {
    ...COOKIE_OPTIONS,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  })
  res.json({ email })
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

export function createApp({
  profileRepository = mysqlProfileRepository,
  storeRepository = mysqlStoreRepository,
  reviewRepository = mysqlReviewRepository,
} = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json())

  app.post('/api/signup', async (req, res) => {
    const creds = readCredentials(req, res)
    if (!creds) return
    const { details, error } = parseAccountDetails(req.body)
    if (error) return res.status(400).json({ error })

    let connection
    try {
      const passwordHash = await hashPassword(creds.password)
      connection = await pool.getConnection()
      // ACID: the account, its profile, and its first session are created together or not at all.
      await connection.beginTransaction()
      const [result] = await connection.execute(
        'INSERT INTO users (email, password_hash) VALUES (?, ?)',
        [creds.email, passwordHash],
      )
      await connection.execute(
        'INSERT INTO user_profiles (user_id, display_name, username) VALUES (?, ?, ?)',
        [result.insertId, details.displayName, details.username],
      )
      const token = await createSession(connection, result.insertId)
      await connection.commit()
      sendSession(res, token, creds.email)
    } catch (err) {
      await connection?.rollback()
      if (err.code === 'ER_DUP_ENTRY') {
        const error = /username/.test(err.sqlMessage) ? 'That username is unavailable.' : 'User already registered'
        return res.status(409).json({ error })
      }
      console.error(err)
      res.status(500).json({ error: 'Something went wrong' })
    } finally {
      connection?.release()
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
      sendSession(res, await createSession(pool, user.id), user.email)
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

  app.use('/api/stores/:storeId/reviews', createReviewRouter({ reviewRepository, storeRepository, profileRepository }))
  app.use('/api/profile', createProfileRouter(profileRepository))
  app.use('/api/stores', createStoreRouter(storeRepository))
  app.use('/api/stores', createRatingsRouter())

  return app
}
