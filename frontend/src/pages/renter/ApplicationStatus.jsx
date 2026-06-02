import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useRenterApplications } from '../../hooks/useApplications'
import { getProperty } from '../../firebase/properties'
import { ApplicationCard } from '../../components/application/ApplicationCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { StatusBadge } from '../../components/application/StatusBadge'

export function ApplicationStatus() {
  const { applications, loading, error } = useRenterApplications()
  const [properties, setProperties] = useState({})

  useEffect(() => {
    const uniqueIds = [...new Set(applications.map(a => a.propertyId))]
    Promise.all(uniqueIds.map(id => getProperty(id).then(p => [id, p])))
      .then(pairs => setProperties(Object.fromEntries(pairs)))
  }, [applications])

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-700 border-t-transparent" />
      </div>
    )
  }

  if (error) {
    return <div className="p-8 text-center text-rose-600">{error}</div>
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My applications</h1>

      {applications.length === 0 ? (
        <EmptyState
          title="No applications yet"
          message="Find a property you love and submit an application."
          action={<Link to="/search" className="text-sm font-medium text-blue-700">Browse listings →</Link>}
        />
      ) : (
        <div className="space-y-3">
          {applications.map(app => (
            <ApplicationCard
              key={app.id}
              application={app}
              propertyTitle={properties[app.propertyId]?.title}
              viewerRole="renter"
            />
          ))}
        </div>
      )}
    </div>
  )
}
