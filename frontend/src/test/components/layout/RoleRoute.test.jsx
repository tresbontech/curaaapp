import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { RoleRoute } from '../../../components/layout/RoleRoute'

vi.mock('../../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

import { useAuth } from '../../../hooks/useAuth'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('RoleRoute', () => {
  it('renders a spinner while auth is loading', () => {
    useAuth.mockReturnValue({ user: null, role: null, loading: true })
    const { container } = render(
      <MemoryRouter>
        <RoleRoute requiredRole="manager"><span>Dashboard</span></RoleRoute>
      </MemoryRouter>
    )
    expect(container.querySelector('.animate-spin')).toBeInTheDocument()
    expect(screen.queryByText('Dashboard')).toBeNull()
  })

  it('redirects unauthenticated users (no user, no role)', () => {
    useAuth.mockReturnValue({ user: null, role: null, loading: false })
    render(
      <MemoryRouter>
        <RoleRoute requiredRole="manager"><span>Dashboard</span></RoleRoute>
      </MemoryRouter>
    )
    expect(screen.queryByText('Dashboard')).toBeNull()
  })

  it('renders children for a user with the correct role', () => {
    useAuth.mockReturnValue({ user: { uid: 'mgr-1' }, role: 'manager', loading: false })
    render(
      <MemoryRouter>
        <RoleRoute requiredRole="manager"><span>Manager Dashboard</span></RoleRoute>
      </MemoryRouter>
    )
    expect(screen.getByText('Manager Dashboard')).toBeInTheDocument()
  })

  it('renders children for a renter on a renter route', () => {
    useAuth.mockReturnValue({ user: { uid: 'usr-1' }, role: 'renter', loading: false })
    render(
      <MemoryRouter>
        <RoleRoute requiredRole="renter"><span>Search Page</span></RoleRoute>
      </MemoryRouter>
    )
    expect(screen.getByText('Search Page')).toBeInTheDocument()
  })

  it('redirects a renter away from a manager-only route', () => {
    useAuth.mockReturnValue({ user: { uid: 'usr-1' }, role: 'renter', loading: false })
    render(
      <MemoryRouter>
        <RoleRoute requiredRole="manager"><span>Manager Only</span></RoleRoute>
      </MemoryRouter>
    )
    expect(screen.queryByText('Manager Only')).toBeNull()
  })

  it('redirects a manager away from a renter-only route', () => {
    useAuth.mockReturnValue({ user: { uid: 'mgr-1' }, role: 'manager', loading: false })
    render(
      <MemoryRouter>
        <RoleRoute requiredRole="renter"><span>Renter Only</span></RoleRoute>
      </MemoryRouter>
    )
    expect(screen.queryByText('Renter Only')).toBeNull()
  })

  it('does not show the spinner once auth has resolved', () => {
    useAuth.mockReturnValue({ user: { uid: 'mgr-1' }, role: 'manager', loading: false })
    const { container } = render(
      <MemoryRouter>
        <RoleRoute requiredRole="manager"><span>Content</span></RoleRoute>
      </MemoryRouter>
    )
    expect(container.querySelector('.animate-spin')).toBeNull()
  })
})
