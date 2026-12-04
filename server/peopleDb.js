// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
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
// [GenAI Use] Model & effort: "GPT-6.2 Sol (Codex). Reasoning effort: High"
// [GenAI Use] Context: "server/profileDb.js, server/tables.sql, tests/full-stack.spec.js"
// [GenAI Use] Changes made/location: "Added a MySQL repository for People search and publicly visible profile
//                                    pictures."
// [GenAI Use] Reflection: This file creates a new repository for People search, so users can find other users through
//                         their profiles. I agree with this change because it allows flexibility and separation of
//                         concerns in the database. No reason to use profile pics for login. Overall, a good design
//                         choice.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "SOCIAL-PEOPLE-GREEN-001"
// [GenAI Use] Prompt: "Search MySQL for People and look up public profile pictures."
// [GenAI Use] LLM Response Start
import { pool } from './db.js'

export const mysqlPeopleRepository = {
  async search(query) {
    const [rows] = await pool.execute(
      `SELECT p.username, CASE WHEN p.visibility = 'public' THEN p.display_name END AS displayName,
              p.bio, a.user_id IS NOT NULL AS hasAvatar
       FROM user_profiles AS p
       LEFT JOIN user_avatars AS a ON a.user_id = p.user_id
       WHERE p.username <> ''
         AND (LOCATE(LOWER(?), LOWER(p.username)) > 0
           OR (p.visibility = 'public' AND LOCATE(LOWER(?), LOWER(p.display_name)) > 0))
       ORDER BY (p.username = ?) DESC, p.username
       LIMIT 50`,
      [query, query, query],
    )
    return rows
  },

  async findAvatar(username) {
    const [rows] = await pool.execute(
      `SELECT a.content_type AS contentType, a.image
       FROM user_avatars AS a
       JOIN user_profiles AS p ON p.user_id = a.user_id
       WHERE p.username = ?`,
      [username],
    )
    return rows[0] ?? null
  },
}
// [GenAI Use] LLM Response End
