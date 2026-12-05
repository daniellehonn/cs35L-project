// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "RATINGS-UI-001"
// [GenAI Use] Prompt: "can you guide me through a thorough understanding of how to implement the ratings function" (recorded excerpt. Full sequence: Unavailable.)
// [GenAI Use] Model & effort: "Claude Opus 5.5. Reasoning effort: Unavailable."
// [GenAI Use] Context: "ThreadMap store ratings. Exact file context: Unavailable."
// [GenAI Use] Changes made/location: "Client helpers for reading and saving ratings."
// [GenAI Use] Reflection: I learned how the React component uses the store ID for both requests and sends the selected number of stars when saving a rating.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "RATINGS-UI-001"
// [GenAI Use] LLM Response Start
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
// [GenAI Use] LLM Response End
