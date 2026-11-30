export function createProfileClient() {
  const observers = new Set()

  async function request(path, options) {
    const response = await fetch(path, options)
    const profile = await response.json().catch(() => null)
    if (!response.ok || !profile) {
      const error = new Error(profile?.error || 'Unable to reach the profile API. Please try again.')
      error.status = response.status
      throw error
    }

    for (const observer of observers) observer(profile)
  }

  return {
    subscribe(observer) {
      observers.add(observer)
      return () => observers.delete(observer)
    },
    load(signal) {
      return request('/api/profile', { signal })
    },
    save(settings) {
      return request('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
    },
    uploadAvatar(image) {
      return request('/api/profile/avatar', {
        method: 'PUT',
        headers: { 'Content-Type': image.type },
        body: image,
      })
    },
    removeAvatar() {
      return request('/api/profile/avatar', { method: 'DELETE' })
    },
  }
}
