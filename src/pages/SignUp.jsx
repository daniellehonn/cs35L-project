import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import './SignUp.css'

function SignUp() {
  const { authenticate } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const isLogin = mode === 'login'

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await authenticate(mode, Object.fromEntries(new FormData(event.currentTarget)))
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} aria-busy={submitting}>
        <span className="site-brand-mark" aria-hidden="true">✧</span>
        <p className="auth-eyebrow">{isLogin ? 'Welcome back' : 'Join ThreadMap'}</p>
        <h1>{isLogin ? 'Log in' : 'Sign up'}</h1>
        <p className="auth-intro">
          {isLogin ? 'Pick up where you left off.' : 'Save your favorite shops and set your preferred area.'}
        </p>
        {!isLogin && (
          <>
            <label>
              Display name
              <input name="displayName" autoComplete="name" maxLength={80} required />
            </label>
            <label>
              Username
              <span className="auth-username">
                <span aria-hidden="true">@</span>
                <input name="username" autoComplete="username" maxLength={30} required />
              </span>
            </label>
          </>
        )}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" minLength={6}
            autoComplete={isLogin ? 'current-password' : 'new-password'} required />
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="submit" className="auth-submit" disabled={submitting}>
          {isLogin ? 'Log in' : 'Sign up'}
        </button>
        <button
          type="button"
          className="auth-switch"
          onClick={() => {
            setError(null)
            setMode(isLogin ? 'signup' : 'login')
          }}
        >
          {isLogin ? 'Need an account? Sign up' : 'Have an account? Log in'}
        </button>
      </form>
    </main>
  )
}

export default SignUp
