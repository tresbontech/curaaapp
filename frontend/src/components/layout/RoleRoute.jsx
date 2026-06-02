import { Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export function RoleRoute({ children, requiredRole }) {
  const { user, role, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-700 border-t-transparent" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  if (role !== requiredRole) {
    const fallback = role === 'manager' ? '/manager/dashboard' : '/search'
    return <Navigate to={fallback} replace />
  }

  return children
}
