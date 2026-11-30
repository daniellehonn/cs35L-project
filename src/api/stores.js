async function request(path) {
  const response = await fetch(path)
  if (response.status === 404) return null
  const body = await response.json().catch(() => null)
  if (!response.ok || !body) throw new Error(body?.error || 'Unable to reach the stores API. Please try again.')
  return body
}

export function getStores() {
  return request('/api/stores')
}

export function getStore(id) {
  return request(`/api/stores/${encodeURIComponent(id)}`)
}
