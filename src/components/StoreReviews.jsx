// [GenAI Use] Prompt ID: "REVIEWS-UI-GREEN-002"
// [GenAI Use] Prompt: "Add reviews section of the store page: list, sign-in link, and add-review form."
// [GenAI Use] Model & effort: "Claude Opus 5.5 (claude-opus-5-5). Reasoning effort: Unavailable"
// [GenAI Use] Context: "src/pages/StoreDetails.jsx, src/components/StoreReviews.jsx, tests/store-reviews.spec.js"
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ReviewCard from './ReviewCard.jsx'
import ReviewForm from './ReviewForm.jsx'
import './StoreReviews.css'

// [GenAI Use] LLM Response Start
import { addReview, getReviews } from '../api/reviews.js'
import { useAuth } from '../auth/authContext.js'

function StoreReviews({ storeId }) {
  const { user } = useAuth() // undefined while loading, null when signed out
  const [result, setResult] = useState({ storeId: null, reviews: [], error: null })

  useEffect(() => {
    let ignore = false
    getReviews(storeId)
      .then((reviews) => { if (!ignore) setResult({ storeId, reviews, error: null }) })
      .catch((err) => { if (!ignore) setResult({ storeId, reviews: [], error: err.message }) })
    return () => { ignore = true }
  }, [storeId])

  // Saves the review and shows it first. If addReview throws, ReviewForm shows the error.
  async function handleSubmit(text) {
    const review = await addReview(storeId, text)
    setResult((current) => ({ ...current, reviews: [review, ...current.reviews] }))
  }

  if (result.storeId !== storeId) return <p role="status">Loading reviews…</p>
  if (result.error) return <p role="alert">Couldn't load reviews: {result.error}</p>

  const { reviews } = result
  const hasReviewed = Boolean(user?.username) && reviews.some((review) => review.author === user.username)

  return (
    <>
    <button className="store-reviews__add-review">
      {user === null && <p><Link to="/signup">Sign in to leave a review</Link></p>}
      {user && !hasReviewed && <ReviewForm onSubmit={handleSubmit} />}
      {hasReviewed && <p>You've reviewed this store.</p>}
    </button>
      {reviews.length === 0 ? (
        <p>No reviews yet.</p>
      ) : (
        <div className="store-reviews__list">
          {reviews.map((review) => <ReviewCard key={review.id} review={review} />)}
        </div>
      )}
    </>
  )
}

export default StoreReviews
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: The StoreReviews component effectively manages the display and submission of reviews for a store. It handles loading states, errors, and user authentication status to conditionally render the appropriate UI elements. The use of useEffect to fetch reviews and the handleSubmit function to add new reviews ensures that the component remains responsive to user actions. Overall, this implementation provides a seamless experience for users interacting with store reviews.