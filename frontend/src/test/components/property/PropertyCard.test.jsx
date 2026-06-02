import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PropertyCard } from '../../../components/property/PropertyCard'

const baseProperty = {
  id: 'prop-1',
  title: 'Modern 2BR Apartment in Austin',
  addressLine1: '123 Main St',
  city: 'Austin',
  state: 'TX',
  bedrooms: 2,
  bathrooms: 1.5,
  monthlyRent: 1500,
  photoUrls: [],
  status: 'available',
}

function wrap(ui) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('PropertyCard', () => {
  it('renders the property title', () => {
    wrap(<PropertyCard property={baseProperty} />)
    expect(screen.getByText('Modern 2BR Apartment in Austin')).toBeInTheDocument()
  })

  it('renders the formatted monthly rent', () => {
    wrap(<PropertyCard property={baseProperty} />)
    expect(screen.getByText('$1,500')).toBeInTheDocument()
  })

  it('renders bedroom count', () => {
    wrap(<PropertyCard property={baseProperty} />)
    expect(screen.getByText('2 bd')).toBeInTheDocument()
  })

  it('renders bathroom count', () => {
    wrap(<PropertyCard property={baseProperty} />)
    expect(screen.getByText('1.5 ba')).toBeInTheDocument()
  })

  it('renders city and state in the address line', () => {
    wrap(<PropertyCard property={baseProperty} />)
    expect(screen.getByText(/Austin, TX/)).toBeInTheDocument()
  })

  it('all links point to the property detail route', () => {
    wrap(<PropertyCard property={baseProperty} />)
    const links = screen.getAllByRole('link')
    links.forEach(link => expect(link).toHaveAttribute('href', '/properties/prop-1'))
  })

  it('renders an <img> when photoUrls contains an entry', () => {
    const withPhoto = { ...baseProperty, photoUrls: ['https://example.com/photo.jpg'] }
    wrap(<PropertyCard property={withPhoto} />)
    const img = screen.getByRole('img')
    expect(img).toHaveAttribute('src', 'https://example.com/photo.jpg')
    expect(img).toHaveAttribute('alt', baseProperty.title)
  })

  it('renders a fallback SVG icon when there are no photos', () => {
    const { container } = wrap(<PropertyCard property={baseProperty} />)
    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('swaps to the fallback SVG when the image errors', () => {
    const withPhoto = { ...baseProperty, photoUrls: ['https://example.com/broken.jpg'] }
    const { container } = wrap(<PropertyCard property={withPhoto} />)
    fireEvent.error(screen.getByRole('img'))
    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('shows the StatusBadge when showStatus is true', () => {
    wrap(<PropertyCard property={baseProperty} showStatus />)
    expect(screen.getByText('Available')).toBeInTheDocument()
  })

  it('hides the StatusBadge when showStatus is false (default)', () => {
    wrap(<PropertyCard property={baseProperty} />)
    expect(screen.queryByText('Available')).toBeNull()
  })

  it('renders the actions slot when provided', () => {
    wrap(<PropertyCard property={baseProperty} actions={<button>Save</button>} />)
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('does not render an actions container when actions is omitted', () => {
    wrap(<PropertyCard property={baseProperty} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
