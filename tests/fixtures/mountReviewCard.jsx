// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "REVIEWCARD-RED-001"
/* [GenAI Use] Prompt: "User: Front end web developer creating a clothing store web app where user can leave reviews for stores they've shopped at.
Context: Create a ReviewCard that contains the following informations:
- user (who posted the review)
- review
- time and date"
(Follow-up answers: use Playwright for tests; show an absolute date and time.) */
// [GenAI Use] Model & effort: "Claude Opus 5.5 (claude-opus-5-5). Reasoning effort: Unavailable"
// [GenAI Use] Context: "src/components/ReviewCard.jsx, src/components/ReviewCard.css, src/components/StoreCard.jsx, src/pages/StoreDetails.jsx, tests/store-details.spec.js, vite.config.js, notes.txt, AGENTS.md"
// [GenAI Use] Changes made/location: "New file. Test-only harness that exposes window.mountReviewCard(review) so Playwright can render ReviewCard on its own."
// [GenAI Use] Reflection: Waiting for Reflection
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "REVIEWCARD-RED-001"
// [GenAI Use] Prompt: "Create a ReviewCard showing the user, review, and time and date."
// [GenAI Use] LLM Response Start
import { createRoot } from 'react-dom/client'
import ReviewCard from '../../src/components/ReviewCard.jsx'

const root = createRoot(document.getElementById('root'))

window.mountReviewCard = (review) => root.render(<ReviewCard review={review} />)
// [GenAI Use] LLM Response End
