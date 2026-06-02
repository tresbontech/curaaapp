import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { signOut } from '../../firebase/auth'
import { useApp } from '../../hooks/useApp'

export function Navbar() {
  const { user, role, profile } = useAuth()
  const { addToast } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleSignOut() {
    await signOut()
    addToast({ message: 'Signed out successfully.', type: 'success' })
    navigate('/login')
  }

  const renterLinks = [
    { to: '/search', label: 'Search' },
    { to: '/saved', label: 'Saved' },
    { to: '/applications', label: 'Applications' },
  ]

  const managerLinks = [
    { to: '/manager/dashboard', label: 'Listings' },
    { to: '/manager/inbox', label: 'Inbox' },
  ]

  const links = role === 'manager' ? managerLinks : role === 'renter' ? renterLinks : []

  return (
    <nav className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="text-xl font-bold text-blue-700 tracking-tight">
            CURAA
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {links.map(link => (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-medium transition-colors ${
                  location.pathname.startsWith(link.to)
                    ? 'text-blue-700'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <span className="text-sm text-gray-600">{profile?.fullName || user.email}</span>
                <button
                  onClick={handleSignOut}
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900">
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Get started
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            onClick={() => setMenuOpen(v => !v)}
            aria-label="Toggle menu"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white px-4 py-3 flex flex-col gap-3">
          {links.map(link => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-gray-700"
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <button
              onClick={() => { setMenuOpen(false); handleSignOut() }}
              className="text-left text-sm font-medium text-gray-700"
            >
              Sign out
            </button>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-gray-700">Sign in</Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-blue-700">Get started</Link>
            </>
          )}
        </div>
      )}
    </nav>
  )
}
