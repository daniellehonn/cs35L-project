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

  async saveSettings(userId, settings) {
    const connection = await pool.getConnection()
    try {
      // ACID atomicity: profile changes are saved together or not at all.
      // If username is taken, rollback undo everything!
      await connection.beginTransaction()

      // The user's row has to exist before updating it.
      await connection.execute(
        `INSERT INTO user_profiles (user_id) VALUES (?)
         ON DUPLICATE KEY UPDATE user_id = user_profiles.user_id`,
        [userId],
      )
      const { displayName, username, bio, visibility, emailNotifications, area } = settings
      await connection.execute(
        `UPDATE user_profiles
         SET display_name = ?, username = ?, bio = ?, visibility = ?, email_notifications = ?, area = ?
         WHERE user_id = ?`,
        [displayName, username, bio, visibility, emailNotifications, area, userId],
      )
      await connection.commit()
    } catch (err) {
      await connection.rollback()
      throw err
    } finally {
      connection.release()
    }
  },

  async findAvatarVersion(userId) {
    const [rows] = await pool.execute(
      'SELECT FLOOR(UNIX_TIMESTAMP(updated_at) * 1000) AS version FROM user_avatars WHERE user_id = ?',
      [userId],
    )
    return rows[0] ? Number(rows[0].version) : null
  },

  async findAvatar(userId) {
    const [rows] = await pool.execute(
      'SELECT content_type AS contentType, image FROM user_avatars WHERE user_id = ?',
      [userId],
    )
    return rows[0] ?? null
  },

  async saveAvatar(userId, { contentType, image }) {
    await pool.execute(
      `INSERT INTO user_avatars (user_id, content_type, image) VALUES (?, ?, ?) AS incoming
       ON DUPLICATE KEY UPDATE content_type = incoming.content_type, image = incoming.image,
         updated_at = CURRENT_TIMESTAMP(3)`,
      [userId, contentType, image],
    )
  },

  async deleteAvatar(userId) {
    await pool.execute('DELETE FROM user_avatars WHERE user_id = ?', [userId])
  },
}
