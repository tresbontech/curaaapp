import { useState } from 'react'
import { FilterBar } from '../../components/property/FilterBar'
import { PropertyGrid } from '../../components/property/PropertyGrid'
import { usePropertySearch } from '../../hooks/useProperties'

export function Search() {
  const [filters, setFilters] = useState({})
  const { properties, loading, error } = usePropertySearch(filters)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Find your next home</h1>
        <p className="text-gray-500 mt-1">Search available rental properties near you.</p>
      </div>
      <FilterBar onSearch={setFilters} loading={loading} />
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {loading ? 'Searching…' : `${properties.length} propert${properties.length === 1 ? 'y' : 'ies'} found`}
        </p>
      </div>
      <PropertyGrid
        properties={properties}
        loading={loading}
        error={error}
        emptyTitle="No properties found"
        emptyMessage="Try a different city or adjust your filters."
      />
    </div>
  )
}
