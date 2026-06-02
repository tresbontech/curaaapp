import { Link } from 'react-router-dom'
import { useManagerProperties } from '../../hooks/useProperties'
import { publishProperty, updateProperty } from '../../firebase/properties'
import { PropertyCard } from '../../components/property/PropertyCard'
import { CardSkeleton, EmptyState } from '../../components/ui/EmptyState'
import { StatusBadge } from '../../components/application/StatusBadge'
import { Button } from '../../components/ui/Button'
import { useApp } from '../../hooks/useApp'

export function Dashboard() {
  const { properties, loading, error } = useManagerProperties()
  const { addToast } = useApp()

  async function handlePublish(propertyId) {
    try {
      await publishProperty(propertyId)
      addToast({ message: 'Listing published!', type: 'success' })
    } catch {
      addToast({ message: 'Failed to publish listing.', type: 'error' })
    }
  }

  const stats = {
    total: properties.length,
    available: properties.filter(p => p.status === 'available').length,
    draft: properties.filter(p => p.status === 'draft').length,
    rented: properties.filter(p => p.status === 'rented').length,
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">My listings</h1>
        <Link to="/manager/listings/new">
          <Button>+ New listing</Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: stats.total },
          { label: 'Available', value: stats.available },
          { label: 'Drafts', value: stats.draft },
          { label: 'Rented', value: stats.rented },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-sm text-gray-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Listings */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : error ? (
        <div className="text-rose-600 text-sm">{error}</div>
      ) : properties.length === 0 ? (
        <EmptyState
          title="No listings yet"
          message="Create your first listing to start receiving applications."
          action={<Link to="/manager/listings/new"><Button>Create listing</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map(property => (
            <PropertyCard
              key={property.id}
              property={property}
              showStatus
              actions={
                <div className="flex gap-2">
                  <Link to={`/manager/listings/${property.id}/edit`} className="flex-1">
                    <Button variant="secondary" size="sm" className="w-full">Edit</Button>
                  </Link>
                  {property.status === 'draft' && (
                    <Button size="sm" onClick={() => handlePublish(property.id)}>
                      Publish
                    </Button>
                  )}
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}
