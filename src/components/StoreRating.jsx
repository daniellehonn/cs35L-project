// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "RATINGS-UI-001"
// [GenAI Use] Prompt: "can you guide me through a thorough understanding of how to implement the ratings function" (recorded excerpt. Full sequence: Unavailable.)
// [GenAI Use] Model & effort: "Claude Opus 5.5. Reasoning effort: Unavailable."
// [GenAI Use] Context: "ThreadMap store ratings. Exact file context: Unavailable."
// [GenAI Use] Changes made/location: "Original ratings component."
// [GenAI Use] Reflection: I learned how the component uses the selected store ID to fetch the rating summary and uses the existing rating to decide whether to show Submit or Update.
// [GenAI Use] Documentation -------

// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "RATINGS-ERROR-001"
// [GenAI Use] Prompt: Exact prompt unavailable. Summary: Review the ratings error state so the page stops showing “Loading ratings…” when the request fails.
// [GenAI Use] Model & effort: "Claude Opus 5.5. Reasoning effort: Unavailable."
// [GenAI Use] Context: "ThreadMap store ratings. Exact file context: Unavailable."
// [GenAI Use] Changes made/location: "Follow-up loading and error display."
// [GenAI Use] Reflection: I learned to keep loading and error states distinct. Once loading fails, the summary no longer tells the user that ratings are still loading.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "RATINGS-UI-001"
// [GenAI Use] LLM Response Start
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getRating, saveRating } from '../api/ratings.js'
import './StoreRating.css'

const STAR_OPTIONS = [1, 2, 3, 4, 5]

export default function StoreRating({ storeId }) {
  const [rating, setRating] = useState(null) // what the backend sent back
  const [selected, setSelected] = useState(null) // star the user clicked
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // load the rating when the page opens
  useEffect(() => {
    getRating(storeId)
      .then((data) => {
        setRating(data)
        setSelected(data.myRating)
      })
      .catch((err) => setError(err.message))
  }, [storeId])

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const data = await saveRating(storeId, selected)
      setRating(data)
      setSelected(data.myRating)
    } catch (err) {
      setError(err.message)
    }
    setSaving(false)
  }

// [GenAI Use] Prompt ID: "RATINGS-ERROR-001"
// [GenAI Use] Prompt: Hide the loading message when a ratings request fails.
// [GenAI Use] LLM Response Start
  let summary = error ? '' : 'Loading ratings...'
// [GenAI Use] LLM Response End
  if (rating && rating.count === 0) {
    summary = 'No ratings yet'
  } else if (rating) {
    summary = rating.average.toFixed(1) + ' out of 5'
  }

  return (
    <section className="store-rating" aria-labelledby="store-rating-title">
      <h2 id="store-rating-title">Ratings</h2>

      <p className="store-rating__average">{summary}</p>
      {rating && rating.count > 0 && (
        <p className="store-rating__count">
          {rating.count} {rating.count === 1 ? 'rating' : 'ratings'}
        </p>
      )}

      {rating && rating.myRating !== null && (
        <p className="store-rating__mine">Your rating: {rating.myRating} out of 5</p>
      )}

      {rating && !rating.canRate && (
        <Link to="/signup">Sign in to rate this store</Link>
      )}

      {rating && rating.canRate && (
        <form onSubmit={handleSubmit}>
          <fieldset className="store-rating__stars">
            <legend>Your rating</legend>
            {STAR_OPTIONS.map((stars) => (
              <label key={stars}>
                <input
                  type="radio"
                  name="stars"
                  value={stars}
                  checked={selected === stars}
                  onChange={() => setSelected(stars)}
                />
                {stars} {stars === 1 ? 'star' : 'stars'}
              </label>
            ))}
          </fieldset>

          <button type="submit" disabled={selected === null || saving}>
            {rating.myRating === null ? 'Submit rating' : 'Update rating'}
          </button>
        </form>
      )}

      {error && <p className="store-rating__error" role="alert">{error}</p>}
    </section>
  )
}
// [GenAI Use] LLM Response End
