import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { pool } from './db.js'
import { mysqlProfileRepository as profiles } from './profileDb.js'

const testDatabase = 'cs35l_profile_test'
const createdUserIds = []

async function createUser() {
  const email = `profile-${randomBytes(12).toString('hex')}@example.test`
  const [result] = await pool.execute(
    'INSERT INTO users (email, password_hash) VALUES (?, ?)',
    [email, 'unused-in-repository-test'],
  )
  createdUserIds.push(result.insertId)
  return result.insertId
}

function newSettings() {
  return {
    displayName: 'Joe Bruin',
    username: `bruin_${randomBytes(10).toString('hex')}`,
    bio: 'Looking for UCLA gear.',
    visibility: 'friends',
    emailNotifications: true,
    area: 'Westwood',
  }
}

test.describe('MySQL profile repository', { tag: '@mysql' }, () => {
  test.beforeAll(async () => {
    if (process.env.MYSQL_DATABASE !== testDatabase) {
      throw new Error(`Set MYSQL_DATABASE=${testDatabase} to run the MySQL profile tests.`)
    }
    const [[row]] = await pool.query('SELECT DATABASE() AS dbName')
    expect(row.dbName).toBe(testDatabase)

    const schema = await readFile(new URL('./tables.sql', import.meta.url), 'utf8')
    for (const statement of schema.split(';')) {
      if (statement.trim()) await pool.query(statement)
    }
  })

  test.afterAll(async () => {
    try {
      for (const userId of createdUserIds) {
        await pool.execute('DELETE FROM users WHERE id = ?', [userId])
      }
    } finally {
      await pool.end()
    }
  })

  test('saves and updates settings', async () => {
    const userId = await createUser()
    const initial = newSettings()
    expect(await profiles.findSettings(userId)).toBeNull()
    await profiles.saveSettings(userId, initial)
    expect(await profiles.findSettings(userId)).toEqual(initial)

    const revised = {
      ...initial, displayName: 'Joseph Bruin', visibility: 'public', emailNotifications: false,
    }
    await profiles.saveSettings(userId, revised)
    expect(await profiles.findSettings(userId)).toEqual(revised)
  })

  test('rejects duplicate usernames', async () => {
    const ownerId = await createUser()
    const otherId = await createUser()
    const owner = newSettings()
    const other = newSettings()
    const conflict = { ...other, username: owner.username.toUpperCase(), bio: 'New draft bio' }
    await profiles.saveSettings(ownerId, owner)

    await expect(profiles.saveSettings(otherId, conflict)).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' })
    // A failed save must not leave a profile row.
    const [rows] = await pool.execute('SELECT user_id FROM user_profiles WHERE user_id = ?', [otherId])
    expect(rows).toHaveLength(0)

    await profiles.saveSettings(otherId, other)
    await expect(profiles.saveSettings(otherId, conflict)).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' })
    expect(await profiles.findSettings(otherId)).toEqual(other)
    expect(await profiles.findSettings(ownerId)).toEqual(owner)
  })
})
