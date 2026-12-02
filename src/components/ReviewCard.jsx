import './ReviewCard.css'


// [GenAI Use] Documentation -------
// [GenAI Use] Prompt: "Help capture the date and time of a review in a <time> element, and format it for display."
// [GenAI Use] Model & effort: "Claude Opus 5.5 (claude-opus-5-5). Reasoning effort: Unavailable"
// [GenAI Use] LLM Response Start
const reviewDateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium', 
  timeStyle: 'short', 
})
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: Created once and reused. Uses the viewer's locale and time zone. This approach ensures that the displayed date and time are easily understandable by users from different regions.

function ReviewCard({ review }) {
  const username = review.author?.trim()
  const author = username || 'Anonymous'

  // Adds '@' prefix for usernames, but not for anonymous reviews. Uses a CSS class to style the author differently if it's a username.
  const authorClassName = username ? 'review-card__author review-card__author--handle' : 'review-card__author'

  return (
    <article className="review-card" aria-label={`Review by ${author}`}>
      <header className="review-card__header">
        <strong className={authorClassName}>{author}</strong>
        <time className="review-card__date" dateTime={review.createdAt}>
          {reviewDateFormat.format(new Date(review.createdAt))}
        </time>
      </header>
      <p className="review-card__body">{review.body}</p>
    </article>
  )
}

export default ReviewCard
