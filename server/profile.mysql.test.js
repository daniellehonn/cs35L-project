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

  test('saves, replaces, and deletes a profile picture', async () => {
    const userId = await createUser()
    expect(await profiles.findAvatarVersion(userId)).toBeNull()

    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
    await profiles.saveAvatar(userId, { contentType: 'image/png', image: png })
    const firstVersion = await profiles.findAvatarVersion(userId)
    const saved = await profiles.findAvatar(userId)
    expect(saved.contentType).toBe('image/png')
    expect(Buffer.compare(saved.image, png)).toBe(0)

    await new Promise(resolve => setTimeout(resolve, 5))
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 9, 9])
    await profiles.saveAvatar(userId, { contentType: 'image/jpeg', image: jpeg })
    expect(await profiles.findAvatarVersion(userId)).toBeGreaterThan(firstVersion)
    expect((await profiles.findAvatar(userId)).contentType).toBe('image/jpeg')

    await profiles.deleteAvatar(userId)
    expect(await profiles.findAvatar(userId)).toBeNull()
  })
})
