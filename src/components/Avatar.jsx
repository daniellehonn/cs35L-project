import { useState } from 'react'

function initials(user) {
  const name = user.displayName?.trim() || user.username || user.email || '?'
  return name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
}

export default function Avatar({ user, className = '' }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const showImage = user.avatarUrl && user.avatarUrl !== failedUrl
  return (
    <span className={`avatar ${className}`} aria-hidden="true">
      {showImage
        ? <img src={user.avatarUrl} alt="" onError={() => setFailedUrl(user.avatarUrl)} />
        : initials(user)}
    </span>
  )
}
