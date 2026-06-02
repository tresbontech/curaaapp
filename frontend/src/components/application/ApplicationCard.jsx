import { Link } from 'react-router-dom'
import { StatusBadge } from './StatusBadge'
import { formatCurrency, formatDate } from '../../utils/formatters'

export function ApplicationCard({ application, propertyTitle, viewerRole }) {
  const linkTo = viewerRole === 'manager'
    ? `/manager/applications/${application.id}`
    : `/applications/${application.id}`

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">
            {propertyTitle || application.propertyId}
          </p>
          {viewerRole === 'manager' && (
            <p className="text-sm text-gray-600">{application.fullName}</p>
          )}
          <p className="text-xs text-gray-500 mt-1">
            Submitted {formatDate(application.submittedAt)}
          </p>
        </div>
        <StatusBadge status={application.status} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        {application.monthlyIncome && (
          <p className="text-xs text-gray-500">
            Income: {formatCurrency(application.monthlyIncome)}/mo
          </p>
        )}
        <Link
          to={linkTo}
          className="ml-auto text-sm font-medium text-blue-700 hover:text-blue-800"
        >
          View →
        </Link>
      </div>
    </div>
  )
}
