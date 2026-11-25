import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createProfileClient } from '../api/profile.js'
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
  const [client] = useState(createProfileClient)
  const [profile, setProfile] = useState(null)
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState(null)
  const [saveStatus, setSaveStatus] = useState('idle')
  const saving = saveStatus === 'saving'

  useEffect(() => {
    const controller = new AbortController()

    // Observer: show the profile returned by GET or by a successful save.
    const unsubscribe = client.subscribe(savedProfile => {
      setProfile(savedProfile)
      setDraft(savedProfile)
    })
    client.load(controller.signal).catch(err => {
      if (!controller.signal.aborted) setError(err)
    })
    return () => {
      unsubscribe()
      controller.abort()
    }
  }, [client])

  function editField(event) {
    const { name, type, checked, value } = event.target
    setDraft(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setError(null)
    setSaveStatus('idle')
  }

  function cancelChanges() {
    setDraft(profile)
    setError(null)
    setSaveStatus('idle')
  }

  // Listener: submitting the form sends the six editable settings to Express.
  async function saveChanges(event) {
    event.preventDefault()
    if (saving) return

    const { displayName, username, bio, visibility, emailNotifications, area } = draft
    setSaveStatus('saving')
    setError(null)
    try {
      await client.save({ displayName, username, bio, visibility, emailNotifications, area })
      setSaveStatus('saved')
    } catch (err) {
      setError(err)
      setSaveStatus('idle')
    }
  }

  if (!profile) {
    return (
      <main className="profile-page">
        <h1>Settings</h1>
        {error ? <ProfileError error={error} /> : <p role="status">Loading settings…</p>}
      </main>
    )
  }

  const accountName = profile.displayName.trim() || profile.username || profile.email
  const initials = accountName.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return (
    <div className="profile-page">
      <header className="profile-topbar">
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">✧</span>
          <span>THREAD<b>MAP</b></span>
        </Link>
        <Link className="back-link" to="/"><span aria-hidden="true">‹</span> Back to home</Link>
        <span className="avatar" aria-label={accountName}>{initials}</span>
      </header>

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
        </aside>

        <form className="settings-form" onSubmit={saveChanges} aria-busy={saving}>
          <SettingsSection id="profile" title="Account info" description="Your public identity on ThreadMap.">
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
            {saveStatus === 'saved' && <p role="status">Settings saved.</p>}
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
