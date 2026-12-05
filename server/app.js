// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "RATINGS-BACKEND-001"
// [GenAI Use] Prompt: "can you guide me to how to do that one pice at a time" (recorded excerpt. Full sequence: Unavailable.)
// [GenAI Use] Model & effort: "Claude Opus 5.5. Reasoning effort: Unavailable."
// [GenAI Use] Context: "ThreadMap store ratings. Exact file context: Unavailable."
// [GenAI Use] Changes made/location: "Ratings router import and mount."
// [GenAI Use] Reflection: I learned that defining a router is separate from mounting it. Mounting the ratings router under /api/stores connects its handlers to the URLs the frontend calls.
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
// [GenAI Use] Context: "server/peopleRoutes.js, server/peopleDb.js, server/profileDb.js"
// [GenAI Use] Changes made/location: "Wired the People router and repository into createApp."
// [GenAI Use] Reflection: In this file, the agent just wired the People routes and repository into app.js.
// [GenAI Use] Documentation -------

import express from 'express'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { pool } from './db.js'
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
// [GenAI Use] Prompt: "Register the People search API."
// [GenAI Use] LLM Response Start
import { mysqlPeopleRepository } from './peopleDb.js'
import { createPeopleRouter } from './peopleRoutes.js'
// [GenAI Use] LLM Response End
import { mysqlProfileRepository } from './profileDb.js'
import { createProfileRouter } from './profileRoutes.js'
import { parseAccountDetails } from './profileSettings.js'
// [GenAI Use] Prompt ID: "RATINGS-BACKEND-001"
// [GenAI Use] LLM Response Start
import { createRatingsRouter } from './ratingsRoutes.js'
// [GenAI Use] LLM Response End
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
  // [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
  // [GenAI Use] Prompt: "Allow the People repository to be supplied like the other repositories."
  // [GenAI Use] LLM Response Start
  peopleRepository = mysqlPeopleRepository,
  // [GenAI Use] LLM Response End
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
  // [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
  // [GenAI Use] Prompt: "Mount the People search and avatar routes."
  // [GenAI Use] LLM Response Start
  app.use('/api/people', createPeopleRouter({ peopleRepository, profileRepository }))
  // [GenAI Use] LLM Response End
  app.use('/api/stores', createStoreRouter(storeRepository))
// [GenAI Use] Prompt ID: "RATINGS-BACKEND-001"
// [GenAI Use] LLM Response Start
  app.use('/api/stores', createRatingsRouter())
// [GenAI Use] LLM Response End

  return app
}
