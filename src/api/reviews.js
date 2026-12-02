const reviewsPath = (storeId) => `/api/stores/${encodeURIComponent(storeId)}/reviews`

// Sends the request and returns the JSON body, or throws an Error with the server's message.
async function request(path, options, fallbackError) {
  const response = await fetch(path, options)
  const body = await response.json().catch(() => null)
  if (!response.ok || !body) throw new Error(body?.error || fallbackError)
  return body
}

export function getReviews(storeId) {
  return request(reviewsPath(storeId), undefined, 'Unable to reach the reviews API. Please try again.')
}

export function addReview(storeId, body) {
  return request(reviewsPath(storeId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  }, 'Unable to save your review. Please try again.')
}