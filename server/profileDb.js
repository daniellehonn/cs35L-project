import { pool } from './db.js'

export const mysqlProfileRepository = {
  async findSession(token) {
    const [rows] = await pool.execute(
      `SELECT s.user_id AS userId, u.email,
              UNIX_TIMESTAMP(s.expires_at) * 1000 AS expiresAt
       FROM sessions AS s
       JOIN users AS u ON u.id = s.user_id
       WHERE s.token = ?`,
      [token],
    )
    return rows[0] ?? null
  },

  async findSettings(userId) {
    const [rows] = await pool.execute(
      `SELECT display_name AS displayName, COALESCE(username, '') AS username,
              bio, visibility, email_notifications AS emailNotifications, area
       FROM user_profiles WHERE user_id = ?`,
      [userId],
    )
    const settings = rows[0]
    if (!settings) return null
    return { ...settings, emailNotifications: Boolean(settings.emailNotifications) }
  },
}
