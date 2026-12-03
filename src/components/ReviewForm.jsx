import React, { useId } from 'react'
import './ReviewForm.css'

const MAX_REVIEW_LENGTH = 2000

function ReviewForm({ onSubmit }) {
    const inputId = useId()
    const [body, setBody] = React.useState('')
    const [error, setError] = React.useState(null)
    const [posting, setPosting] = React.useState(false)

    async function handleSubmit(event) {
        event.preventDefault()
        setPosting(true)
        setError(null)
        try {
            await onSubmit(body)
            setBody('')
        } catch (err) {
            setError(err.message || 'Unable to submit review. Please try again.')
        } finally {
            setPosting(false)
        } 
    }

    return (
        <form className="review-form" onSubmit={handleSubmit}>
            <label className="review-form__label" htmlFor={inputId}>
                Your review
            </label>
            <textarea
                id={inputId}
                className="review-form__input"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={MAX_REVIEW_LENGTH}
                disabled={posting}
                placeholder="Share your thoughts about this store..."
            />
            {error && <p className="review-form__error" role="alert">{error}</p>}
            <button
                className="review-form__submit"
                type="submit"
                disabled={posting || !body.trim()}
            >
                {posting ? 'Posting...' : 'Post Review'}
            </button>
        </form>
    )
}

export default ReviewForm