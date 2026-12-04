// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
// [GenAI Use] Prompt (first message):
// Read AGENTS.md. Follow test driven generation practices
//
// Goal: Add friends, followers, social feed, user search bar features
//
// we will do this on on branch called something along the lines of feature: user-to-user interactions
//
// Some User stories to start:
//
// As a influencer, I want to have people to follow me, so that they can see my reviews in a social feed.
//
// As a review reading shopper, I want to be able to click on a profile from a review if it is public, so that I can see the users profile and reviews
//
// As a friends-only user, I want when people follow me I have to follow them back, so that only friends (2 users following each other) can see my reviews. (otherwise reviews posted by friends-only accounts are Anonymous User.
//
// create more user stories applicable. we can refine them together.
//
// create good acceptance criteria.
//
// only technical details I want are to use searching the MySQL database in some way/shape to be included in this feature.
//
// Ensure your frontend, backend, & tests match the style of existing features in the repository.
//
// [GenAI Use] Prompt (follow-up):
// partial is fine. Imagine similar to Instagram. User, pfp, and bio public all other details are friends only
//
// Make 2 feeds. Discover which will show latest reviews & following which will show following reviews
//
// [GenAI Use] Follow-up to the follow-up: "Green slice next"
// [GenAI Use] Follow-up to the follow-up to the follow-up: "final part refactor"
// [GenAI Use] Model switch: "GPT-6.2 Sol (Codex) to GPT-6.2 Astra (Codex)"
// [GenAI Use] Prompt: "anything else that could be refactored for this feature branch before i merge to main?"
// [GenAI Use] Selected text:
// The one thing I’d add before merging is a privacy assertion. The MySQL test creates a Friends-only user with a blank
// display name. Give that user a distinctive display name, then verify that searching by username returns the account
// with displayName: null and searching by the private display name returns no match. The SQL already implements both
// rules, but the current test would still pass if either rule broke. full-stack.spec.js · peopleDb.js
//
// Two optional refactors stood out:
// - Shared search field. Home, Store Directory, and People repeat the same label, icon, and input markup. This is the
// smallest cleanup I’d consider now. Each page can pass its own label, placeholder, value, and change handler.
// - Shared session lookup. People, Profile, and Reviews each read the cookie, look up the session, and check its
// expiration. I’d extract that logic into server/session.js when you add the follow endpoint. Each route can keep its
// own sign-in message.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "server/peopleRoutes.js, server/profileRoutes.js, server/reviewRoutes.js, server/profileDb.js"
// [GenAI Use] Changes made/location: "Extracted findActiveSession from the three routers. It reads the cookie, looks up the session, and checks its expiry."
// [GenAI Use] Reflection: This is the reuse I wanted. Three routes were checking the same cookie & expiration, so now that lives in one place.
// [GenAI Use] Documentation -------

export const readSessionToken = (req) =>
  req.get('cookie')?.match(/(?:^|;\s*)access_token=([a-f0-9]{64})(?=;|$)/)?.[1]

// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-REFACTOR-002"
// [GenAI Use] Prompt: "Share active session lookup across People, Profile, and Reviews."
// [GenAI Use] LLM Response Start
export async function findActiveSession(req, profileRepository) {
  const token = readSessionToken(req)
  if (!token) return null

  const session = await profileRepository.findSession(token)
  return session?.expiresAt > Date.now() ? session : null
}
// [GenAI Use] LLM Response End
