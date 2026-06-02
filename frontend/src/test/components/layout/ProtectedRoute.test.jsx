import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from '../../../components/layout/ProtectedRoute'

vi.mock('../../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

import { useAuth } from '../../../hooks/useAuth'

beforeEach(() => {
  vi.clearAllMocks()
})

// Wrap in a real Routes tree so <Navigate to="/login"> renders the login
// leaf and stops — without Routes, the Navigate triggers a location change
// that re-renders ProtectedRoute in an infinite loop (useLocation + state
// grows with each iteration, OOM-ing the fork).
function wrap(children, initialEntries = ['/dashboard']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="*" element={<ProtectedRoute>{children}</ProtectedRoute>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('ProtectedRoute', () => {
  it('renders a spinner while auth is loading', () => {
    useAuth.mockReturnValue({ user: null, loading: true })
    const { container } = wrap(<span>Protected</span>)
    expect(container.querySelector('.animate-spin')).toBeInTheDocument()
    expect(screen.queryByText('Protected')).toBeNull()
  })

  it('does not render children while loading', () => {
    useAuth.mockReturnValue({ user: null, loading: true })
    wrap(<span>Protected</span>)
    expect(screen.queryByText('Protected')).toBeNull()
  })

  it('redirects to /login when the user is not authenticated', () => {
    useAuth.mockReturnValue({ user: null, loading: false })
    wrap(<span>Protected</span>)
    expect(screen.queryByText('Protected')).toBeNull()
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('renders children when the user is authenticated', () => {
    useAuth.mockReturnValue({ user: { uid: 'user-1' }, loading: false })
    wrap(<span>Protected content</span>)
    expect(screen.getByText('Protected content')).toBeInTheDocument()
  })

  it('does not show the spinner once auth has resolved', () => {
    useAuth.mockReturnValue({ user: { uid: 'user-1' }, loading: false })
    const { container } = wrap(<span>Content</span>)
    expect(container.querySelector('.animate-spin')).toBeNull()
  })
})
