import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContext.js'

async function postJson(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error || 'Something went wrong. Please try again.')
  return data
}

const fetchUser = () =>
  fetch('/api/profile')
    .then(response => (response.ok ? response.json() : null))
    .catch(() => null)
    .then(toUser)

const toUser = profile => profile && {
  email: profile.email,
  displayName: profile.displayName,
  username: profile.username,
  avatarUrl: profile.avatarUrl,
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    let ignore = false
    fetchUser().then(current => { if (!ignore) setUser(current) })
    return () => { ignore = true }
  }, [])

  const authenticate = useCallback(async (mode, credentials) => {
    const { email } = await postJson(`/api/${mode}`, credentials)
    setUser((await fetchUser()) ?? { email })
  }, [])

  const updateUser = useCallback(profile => setUser(toUser(profile)), [])

  const logOut = useCallback(async () => {
    await fetch('/api/logout', { method: 'POST' }).catch(() => null)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, authenticate, logOut, updateUser }), [user, authenticate, logOut, updateUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
