const defaultSettings = {
  displayName: '',
  username: '',
  bio: '',
  visibility: 'public',
  emailNotifications: false,
  area: '',
}

export function profileResponse(session, settings) {
  return { email: session.email, ...(settings ?? defaultSettings) }
}

function isTextWithinLimit(value, limit) {
  return typeof value === 'string' && Array.from(value).length <= limit
}

export function parseSettings(body) {
  const { displayName, username, bio, visibility, emailNotifications, area } = body ?? {}
  const cleanUsername = typeof username === 'string' ? username.trim() : ''
  if (!cleanUsername || !isTextWithinLimit(cleanUsername, 30)) {
    return { error: 'Please enter a valid username.' }
  }
  if (!isTextWithinLimit(displayName, 80) || !isTextWithinLimit(bio, 500) || !isTextWithinLimit(area, 100)) {
    return { error: 'Please check your profile details.' }
  }
  if (visibility !== 'public' && visibility !== 'friends') {
    return { error: 'Please choose a valid visibility setting.' }
  }
  if (typeof emailNotifications !== 'boolean') {
    return { error: 'Please choose a valid notification setting.' }
  }

  return { settings: { displayName, username: cleanUsername, bio, visibility, emailNotifications, area } }
}
