import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import Avatar from '../components/Avatar.jsx'
import { useProfileSettings } from '../hooks/useProfileSettings.js'
import './UserProfile.css'

// These are SVG Icons using path commands
const icons = {
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
  privacy: 'M8 10V7a4 4 0 0 1 8 0v3M5 10h14a1 1 0 0 1 1 1v9H4v-9a1 1 0 0 1 1-1Z',
  notifications: 'M5 16c2-2 2-4 2-7a5 5 0 0 1 10 0c0 3 0 5 2 7l1 2H4ZM10 21h4',
  preferences: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14 10a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z',
  link: 'm10 13 4-4m-6 2-2 2a4 4 0 0 0 6 6l3-3m1-5 2-2a4 4 0 0 0-6-6L9 6',
}

function Icon({ name }) {
  return (
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  )
}

function SettingsSection({ id, title, description, children }) {
  return (
    <section id={id} className="settings-card">
      <header className="card-heading">
        <span className="icon-tile"><Icon name={id} /></span>
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </header>
      {children}
    </section>
  )
}

function ProfileError({ error }) {
  return (
    <p role="alert">
      {error.message}
      {error.status === 401 && <> <Link to="/signup">Sign up or log in</Link></>}
    </p>
  )
}

export default function UserProfile() {
  const {
    profile, draft, error, saving, saved, editField, cancelChanges, saveChanges,
    avatarBusy, avatarError, uploadAvatar, removeAvatar,
  } = useProfileSettings()
  const { logOut, updateUser } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (profile) updateUser(profile)
  }, [profile, updateUser])

  async function handleLogOut() {
    await logOut()
    navigate('/')
  }

  if (!profile) {
    return (
      <main className="profile-page profile-empty">
        <h1>Settings</h1>
        {error ? <ProfileError error={error} /> : <p role="status">Loading settings…</p>}
      </main>
    )
  }

  return (
    <div className="profile-page">

      <main className="settings-layout">
        <aside>
          <p className="eyebrow">Account</p>
          <h1>Settings</h1>
          <p>Manage your profile, privacy, and ThreadMap preferences.</p>
          <nav aria-label="Settings sections">
            <a href="#profile"><Icon name="profile" /> Profile</a>
            <a href="#privacy"><Icon name="privacy" /> Privacy</a>
            <a href="#notifications"><Icon name="notifications" /> Notifications</a>
            <a href="#preferences"><Icon name="preferences" /> Preferences</a>
          </nav>
          <button type="button" className="logout-button" onClick={handleLogOut}>Log out</button>
        </aside>

        <form className="settings-form" onSubmit={saveChanges} aria-busy={saving}>
          <SettingsSection id="profile" title="Account info" description="Your public identity on ThreadMap.">
            <section className="avatar-editor" aria-label="Profile picture">
              <Avatar user={profile} className="avatar-large" />
              <div>
                <strong>Profile picture</strong>
                <p>PNG, JPEG, or WebP. It will be cropped to a square.</p>
                <div className="avatar-actions">
                  <label className="avatar-upload" aria-disabled={avatarBusy}>
                    {avatarBusy ? 'Uploading…' : 'Upload photo'}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only"
                      aria-label="Upload photo" onChange={uploadAvatar} disabled={avatarBusy} />
                  </label>
                  {profile.avatarUrl && (
                    <button type="button" onClick={removeAvatar} disabled={avatarBusy}>Remove</button>
                  )}
                </div>
                {avatarError && <p className="avatar-error" role="alert">{avatarError}</p>}
              </div>
            </section>
            <div className="account-fields">
              <label>Display name
                <input name="displayName" value={draft.displayName} onChange={editField} disabled={saving} />
              </label>
              <label>Username
                <span className="username-field">
                  <span aria-hidden="true">@</span>
                  <input name="username" value={draft.username} onChange={editField} disabled={saving} required />
                </span>
              </label>
              <label className="full-width">Email address
                <input name="email" type="email" value={profile.email} readOnly />
              </label>
              <label className="full-width">Public bio
                <textarea name="bio" rows="3" value={draft.bio} onChange={editField} disabled={saving} />
              </label>
            </div>

            <div className="account-row">
              <span className="icon-tile"><Icon name="link" /></span>
              <div><strong>Linked accounts</strong><p>No social accounts connected</p></div>
              <button type="button" disabled>Connect</button>
            </div>
            <div className="account-row">
              <span className="icon-tile"><Icon name="privacy" /></span>
              <div><strong>Password reset</strong><p>Available when sign-in is connected</p></div>
              <button type="button" disabled>Reset</button>
            </div>
          </SettingsSection>

          <SettingsSection id="privacy" title="Privacy" description="Choose who can see your activity and lists.">
            <div className="privacy-options" role="radiogroup" aria-label="Activity and list visibility">
              <label><input type="radio" name="visibility" value="public" checked={draft.visibility === 'public'} onChange={editField} disabled={saving} /> Public</label>
              <label><input type="radio" name="visibility" value="friends" checked={draft.visibility === 'friends'} onChange={editField} disabled={saving} /> Friends only</label>
            </div>
          </SettingsSection>

          <SettingsSection id="notifications" title="Notifications">
            <label><input type="checkbox" name="emailNotifications" checked={draft.emailNotifications} onChange={editField} disabled={saving} /> Email notifications</label>
          </SettingsSection>

          <SettingsSection id="preferences" title="Preferences">
            <label>Preferred area <input name="area" placeholder="e.g. Westwood" value={draft.area} onChange={editField} disabled={saving} /></label>
          </SettingsSection>

          <footer className="settings-actions">
            {error && <ProfileError error={error} />}
            {saved && <p role="status">Settings saved.</p>}
            <button type="button" onClick={cancelChanges} disabled={saving}>Cancel</button>
            <button type="submit" className="save-button" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </footer>
        </form>
      </main>
    </div>
  )
}
