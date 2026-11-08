import express from 'express'
import { createClient } from '@supabase/supabase-js'

const app = express()
app.use(express.json())

const createSupabase = () =>
  createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false } },
  )

const sendAuthResult = (res, { data, error }) => {
  if (error) {
    return res.status(error.status ?? 400).json({ error: error.message })
  }
  res.cookie('access_token', data.session.access_token, {
    httpOnly: true,
    sameSite: 'lax',
  })
  res.json({ email: data.user.email })
}

app.post('/api/signup', async (req, res) => {
  const { email, password } = req.body
  sendAuthResult(res, await createSupabase().auth.signUp({ email, password }))
})

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body
  sendAuthResult(
    res,
    await createSupabase().auth.signInWithPassword({ email, password }),
  )
})

app.listen(3001)
