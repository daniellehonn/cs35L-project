// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "REVIEWS-API-GREEN-001"
// [GenAI Use] Prompt: "MySQL review repository: list a store's reviews and add a review. The author is the reviewer's current username, looked up when reviews are read. The repository returns dates as Date objects, like mysql2 does. Create a listReviews(storeId) method that returns a store's reviews with the author's username. Create an addReview(storeId, userId, body) method inserts a review and returns it with its username and created_at.
// [GenAI Use] Context: "server/reviews.test.js, server/reviews.mysql.test.js, server/tables.sql, server/storeDb.js, server/profileDb.js, server/db.js"
// [GenAI Use] Changes made/location: "Whole file (replaced a copy of profileDb.js). mysqlReviewRepository with listReviews(storeId), a store's reviews with the author's username, newest first, and addReview(storeId, userId, body), which inserts a review and returns it with its username and created_at. The LLM provided the code as chunks and the user placed them."
// [GenAI Use] Reflection: Waiting for Reflection
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "REVIEWS-API-GREEN-001"
// [GenAI Use] Prompt: "MySQL review repository: list a store's reviews and add a review."
// [GenAI Use] LLM Response Start
import { pool } from './db.js'

// The author is the reviewer's current username, looked up when reviews are read.
const SELECT_REVIEWS = `
  SELECT r.id, p.username AS author, r.body, r.created_at AS createdAt
  FROM reviews AS r
  LEFT JOIN user_profiles AS p ON p.user_id = r.user_id`

export const mysqlReviewRepository = {
  async listReviews(storeId) {
    const [rows] = await pool.execute(
      `${SELECT_REVIEWS} WHERE r.store_id = ? ORDER BY r.created_at DESC, r.id DESC`,
      [storeId],
    )
    return rows
  },

  async addReview(storeId, userId, body) {
    const [result] = await pool.execute(
      'INSERT INTO reviews (store_id, user_id, body) VALUES (?, ?, ?)',
      [storeId, userId, body],
    )
    const [rows] = await pool.execute(`${SELECT_REVIEWS} WHERE r.id = ?`, [result.insertId])
    return rows[0]
  },
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: The implementation joins the reviews table with the user_profiles table to get the author's username. The mysqlReviewRepository provides two methods: listReviews and addReview. listReviews retrieves all reviews for a given store, including the author's username, ordered by creation date (newest first). addReview inserts a new review for a store by a user and returns the newly created review with the author's username and creation timestamp. This repository allows for managing store reviews in a MySQL database while ensuring that the author's current username is reflected in the retrieved reviews.
