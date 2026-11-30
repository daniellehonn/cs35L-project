export function createProfileClient() {
  const observers = new Set()

  async function request(options) {
    const response = await fetch('/api/profile', options)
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
      return request({ signal })
    },
    save(settings) {
      return request({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
    },
  }
}
