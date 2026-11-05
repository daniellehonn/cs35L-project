import { useState } from 'react'
import './App.css'

function App() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState(null)
  const [error, setError] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError(null)
    const form = new FormData(event.currentTarget)
    const res = await fetch(`/api/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(form)),
    })
    const body = await res.json()
    if (res.ok) {
      setEmail(body.email)
    } else {
      setError(body.error)
    }
  }

  if (email) {
    return <p>Logged in as {email}</p>
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <h1>{mode === 'login' ? 'Log in' : 'Sign up'}</h1>
      <label>
        Email
        <input name="email" type="email" required />
      </label>
      <label>
        Password
        <input name="password" type="password" required />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
      <button
        type="button"
        onClick={() => {
          setError(null)
          setMode(mode === 'login' ? 'signup' : 'login')
        }}
      >
        {mode === 'login' ? 'Need an account? Sign up' : 'Have an account? Log in'}
      </button>
    </form>
  )
}

export default App
