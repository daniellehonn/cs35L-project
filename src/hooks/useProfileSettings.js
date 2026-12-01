import { useEffect, useState } from 'react'
import { createProfileClient } from '../api/profile.js'
import { resizeAvatar } from '../profile/resizeAvatar.js'

export function useProfileSettings() {
  const [client] = useState(createProfileClient)
  const [profile, setProfile] = useState(null)
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState(null)
  const [saveStatus, setSaveStatus] = useState('idle')
  const [avatarStatus, setAvatarStatus] = useState({ busy: false, error: null })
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

  async function changeAvatar(action) {
    setAvatarStatus({ busy: true, error: null })
    try {
      await action()
      setAvatarStatus({ busy: false, error: null })
    } catch (err) {
      setAvatarStatus({ busy: false, error: err.message })
    }
  }

  function uploadAvatar(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (file) changeAvatar(async () => client.uploadAvatar(await resizeAvatar(file)))
  }

  function removeAvatar() {
    changeAvatar(() => client.removeAvatar())
  }

  return {
    profile,
    avatarBusy: avatarStatus.busy,
    avatarError: avatarStatus.error,
    uploadAvatar,
    removeAvatar,
    draft,
    error,
    saving,
    saved: saveStatus === 'saved',
    editField,
    cancelChanges,
    saveChanges,
  }
}
