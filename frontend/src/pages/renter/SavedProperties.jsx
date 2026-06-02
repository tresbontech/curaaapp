import { useState, useEffect } from 'react'
import { subscribeToSavedProperties } from '../../firebase/savedProperties'
import { getProperty } from '../../firebase/properties'
import { PropertyGrid } from '../../components/property/PropertyGrid'
import { useAuth } from '../../hooks/useAuth'

export function SavedProperties() {
  const { user } = useAuth()
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    const unsub = subscribeToSavedProperties(user.uid, async (saves) => {
      try {
        const results = await Promise.all(saves.map(s => getProperty(s.propertyId)))
        setProperties(results.filter(Boolean))
        setLoading(false)
      } catch (err) {
        setError(err.message)
        setLoading(false)
      }
    })
    return unsub
  }, [user])

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Saved properties</h1>
      <PropertyGrid
        properties={properties}
        loading={loading}
        error={error}
        emptyTitle="No saved properties yet"
        emptyMessage="Browse listings and save the ones you're interested in."
      />
    </div>
  )
}
