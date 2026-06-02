import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useManagerApplications } from '../../hooks/useApplications'
import { ApplicationCard } from '../../components/application/ApplicationCard'
import { EmptyState } from '../../components/ui/EmptyState'

const STATUS_FILTERS = ['all', 'pending', 'approved', 'declined', 'withdrawn']

export function ApplicationInbox() {
  const [statusFilter, setStatusFilter] = useState('all')
  const { applications, loading, error } = useManagerApplications(statusFilter)

  const counts = { all: applications.length }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Application inbox</h1>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_FILTERS.map(status => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors capitalize ${
              statusFilter === status
                ? 'bg-blue-700 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-700 border-t-transparent" />
        </div>
      ) : error ? (
        <div className="text-rose-600 text-sm">{error}</div>
      ) : applications.length === 0 ? (
        <EmptyState
          title="No applications"
          message={statusFilter === 'all' ? 'Applications will appear here when renters apply to your listings.' : `No ${statusFilter} applications.`}
        />
      ) : (
        <div className="space-y-3">
          {applications.map(app => (
            <ApplicationCard
              key={app.id}
              application={app}
              viewerRole="manager"
            />
          ))}
        </div>
      )}
    </div>
  )
}
