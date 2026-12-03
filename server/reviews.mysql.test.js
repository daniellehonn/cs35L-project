// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "REVIEWS-API-RED-001"
/* [GenAI Use] Prompt: "User: A software engineer is building a web app that allows users to view and add reviews for stores. The engineer wants to write tests for the reviews API using Playwright.
Context: A web app has a reviews API that allows users to view and add reviews for stores. The API endpoints are:
- GET /api/stores/:id/reviews: Returns a list of reviews for the store with the given ID.
- POST /api/stores/:id/reviews: Adds a new review for the store with the given ID. Requires authentication.
The API should return appropriate HTTP status codes and error messages for various scenarios, such as when a user is not signed in, when the review text is empty or too long, or when a user tries to add multiple reviews for the same store." */
// [GenAI Use] Model & effort: "Claude Opus 5.5 (claude-opus-5-5). Reasoning effort: Unavailable"
// [GenAI Use] Context: "server/tables.sql, server/storeDb.js, server/profileDb.js, server/stores.mysql.test.js, server/profile.mysql.test.js, AGENTS.md"
// [GenAI Use] Changes made/location: "New Red @mysql tests for mysqlReviewRepository (server/reviewDb.js): listReviews returns a store's reviews with usernames, newest first; addReview saves and returns a review with the username; addReview rejects a second review of the same store by the same user (ER_DUP_ENTRY)."
// [GenAI Use] Prompt ID: "REVIEWS-API-RED-001"
// [GenAI Use] Prompt: "Red MySQL tests for listing and adding store reviews."
// [GenAI Use] LLM Response Start
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { pool } from './db.js'
import { mysqlReviewRepository } from './reviewDb.js'

const testDatabase = 'cs35l_profile_test'
const userIds = {}
let storeId

test.describe('mysqlReviewRepository', { tag: '@mysql' }, () => {
  test.beforeAll(async () => {
    if (process.env.MYSQL_DATABASE !== testDatabase) {
      throw new Error(`Set MYSQL_DATABASE=${testDatabase} to run the MySQL review tests.`)
    }
    const [[row]] = await pool.query('SELECT DATABASE() AS dbName')
    expect(row.dbName).toBe(testDatabase)

    const schema = await readFile(new URL('./tables.sql', import.meta.url), 'utf8')
    for (const statement of schema.split(';')) {
      if (statement.trim()) await pool.query(statement)
    }

    const [store] = await pool.query(
      `INSERT INTO stores (place_id, name, categories, neighborhood, lat, lon)
       VALUES ('review-test', 'Review Test Store', '[]', 'Echo Park', 34.07, -118.25)`,
    )
    storeId = store.insertId
    for (const username of ['maya_review_test', 'joe_review_test', 'sam_review_test']) {
      const [user] = await pool.query('INSERT INTO users (email, password_hash) VALUES (?, ?)', [`${username}@example.test`, 'unused'])
      await pool.query('INSERT INTO user_profiles (user_id, username) VALUES (?, ?)', [user.insertId, username])
      userIds[username] = user.insertId
    }
    // Maya and Joe have reviewed the store; Sam has not.
    await pool.query(
      'INSERT INTO reviews (store_id, user_id, body, created_at) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
      [storeId, userIds.maya_review_test, 'Great denim selection.', '2026-11-30 23:45:00',
        storeId, userIds.joe_review_test, 'Friendly staff.', '2026-12-01 18:00:00'],
    )
  })

  test.afterAll(async () => {
    // Deleting the store and users also deletes their reviews (ON DELETE CASCADE).
    await pool.query('DELETE FROM stores WHERE id = ?', [storeId])
    await pool.query('DELETE FROM users WHERE id IN (?)', [Object.values(userIds)])
  })

  test('lists a store\'s reviews with usernames, newest first', async () => {
    const reviews = await mysqlReviewRepository.listReviews(storeId)
    expect(reviews.map((review) => [review.author, review.body])).toEqual([
      ['joe_review_test', 'Friendly staff.'],
      ['maya_review_test', 'Great denim selection.'],
    ])
  })

  test('adds a review and returns it with the username', async () => {
    const review = await mysqlReviewRepository.addReview(storeId, userIds.sam_review_test, 'Love the vintage racks.')
    expect(review).toEqual({ id: expect.any(Number), author: 'sam_review_test', body: 'Love the vintage racks.', createdAt: expect.any(Date) })
    expect((await mysqlReviewRepository.listReviews(storeId))[0]).toEqual(review)
  })

  test('rejects a second review of the same store by the same user', async () => {
    await expect(
      mysqlReviewRepository.addReview(storeId, userIds.maya_review_test, 'Another review.'),
    ).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' })
  })
})
// [GenAI Use] LLM Response End