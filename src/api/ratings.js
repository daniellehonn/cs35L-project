// Talks to the backend ratings routes.
// Both return { average, count, myRating, canRate }.

async function handleResponse(response) {
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    throw new Error(data?.error || 'Something went wrong. Please try again.')
  }
  return data
}

export async function getRating(storeId) {
  const response = await fetch('/api/stores/' + storeId + '/rating')
  return handleResponse(response)
}

export async function saveRating(storeId, stars) {
  const response = await fetch('/api/stores/' + storeId + '/rating', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stars: stars }),
  })
  return handleResponse(response)
}
