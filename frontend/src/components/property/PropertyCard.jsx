import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatCurrency } from '../../utils/formatters'
import { StatusBadge } from '../application/StatusBadge'

export function PropertyCard({ property, showStatus = false, actions }) {
  const [imgError, setImgError] = useState(false)
  const thumb = property.photoUrls?.[0]

  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow">
      <Link to={`/properties/${property.id}`} className="block">
        <div className="h-48 bg-gray-100 overflow-hidden relative">
          {thumb && !imgError ? (
            <img
              src={thumb}
              alt={property.title}
              className="h-full w-full object-cover"
              loading="lazy"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-gray-300">
              <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 9.75L12 3l9 6.75V21H3V9.75z" />
              </svg>
            </div>
          )}
          {showStatus && (
            <div className="absolute top-2 left-2">
              <StatusBadge status={property.status} />
            </div>
          )}
        </div>
      </Link>

      <div className="p-4">
        <Link to={`/properties/${property.id}`}>
          <h3 className="font-semibold text-gray-900 truncate hover:text-blue-700 transition-colors">
            {property.title}
          </h3>
        </Link>
        <p className="text-sm text-gray-500 mt-0.5 truncate">
          {property.addressLine1}, {property.city}, {property.state}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <p className="text-lg font-bold text-blue-700">
            {formatCurrency(property.monthlyRent)}<span className="text-sm font-normal text-gray-500">/mo</span>
          </p>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span>{property.bedrooms} bd</span>
            <span>{property.bathrooms} ba</span>
          </div>
        </div>
        {actions && <div className="mt-3">{actions}</div>}
      </div>
    </div>
  )
}
