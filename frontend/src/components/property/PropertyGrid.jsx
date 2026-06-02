import { PropertyCard } from './PropertyCard'
import { CardSkeleton, EmptyState } from '../ui/EmptyState'

export function PropertyGrid({ properties, loading, error, emptyTitle, emptyMessage, renderActions }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
        Failed to load properties: {error}
      </div>
    )
  }

  if (!properties.length) {
    return (
      <EmptyState
        title={emptyTitle || 'No properties found'}
        message={emptyMessage || 'Try adjusting your search filters.'}
        icon={
          <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9.75L12 3l9 6.75V21H3V9.75z" />
          </svg>
        }
      />
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {properties.map(property => (
        <PropertyCard
          key={property.id}
          property={property}
          actions={renderActions?.(property)}
        />
      ))}
    </div>
  )
}
