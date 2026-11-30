import { useState } from 'react'

export default function StoreSwatch({ store, className = '' }) {
  const [imageFailed, setImageFailed] = useState(false)
  if (store.image && !imageFailed) {
    return (
      <img className={`shop-swatch shop-swatch-image ${className}`} src={store.image} alt="" loading="lazy"
        onError={() => setImageFailed(true)} />
    )
  }
  return <span className={`shop-swatch swatch-${store.swatch} ${className}`} aria-hidden="true">{store.monogram}</span>
}
