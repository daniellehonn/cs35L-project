import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import StoreDirectory from './StoreDirectory.jsx'
import { sampleStores } from '../api/stores.js'

function renderPage() {
  render(
    <MemoryRouter>
      <StoreDirectory />
    </MemoryRouter>,
  )
}

describe('StoreDirectory', () => {
  it('shows a loading message before stores arrive', () => {
    renderPage()
    expect(screen.getByText(/loading stores/i)).toBeInTheDocument()
  })

  it('lists every store once loaded', async () => {
    renderPage()
    expect(await screen.findByRole('link', { name: 'Bruin Books' })).toBeInTheDocument()
    const storeLinks = screen.getAllByRole('link')
    expect(storeLinks).toHaveLength(sampleStores.length)
    expect(storeLinks[0]).toHaveAttribute('href', '/stores/1')
  })
})