import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getProperty } from '../../firebase/properties'
import { saveProperty, unsaveProperty, subscribeToSavedProperties } from '../../firebase/savedProperties'
import { PhotoGallery } from '../../components/property/PhotoGallery'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/EmptyState'
import { useAuth } from '../../hooks/useAuth'
import { useApp } from '../../hooks/useApp'
import { formatCurrency, formatDate, formatAddress } from '../../utils/formatters'

export function PropertyDetail() {
  const { id } = useParams()
  const { user, role } = useAuth()
  const { addToast } = useApp()
  const navigate = useNavigate()

  const [property, setProperty] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)

  useEffect(() => {
    getProperty(id)
      .then(data => { setProperty(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!user) return
    const unsub = subscribeToSavedProperties(user.uid, saves => {
      setSaved(saves.some(s => s.propertyId === id))
    })
    return unsub
  }, [user, id])

  async function handleSaveToggle() {
    if (!user) return navigate('/login')
    setSaveLoading(true)
    try {
      if (saved) {
        await unsaveProperty(user.uid, id)
        addToast({ message: 'Removed from saved.', type: 'info' })
      } else {
        await saveProperty(user.uid, id)
        addToast({ message: 'Saved to your list!', type: 'success' })
      }
    } finally {
      setSaveLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-4">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-5 w-1/3" />
      </div>
    )
  }

  if (!property) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 text-center">
        <p className="text-gray-500">Property not found.</p>
        <Link to="/search" className="mt-4 inline-block text-blue-700 font-medium">← Back to search</Link>
      </div>
    )
  }

  const amenities = [
    property.petFriendly && 'Pet friendly',
    property.parkingAvailable && 'Parking available',
    property.laundryAvailable && 'Laundry',
    ...(property.amenities || []),
  ].filter(Boolean)

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <PhotoGallery photos={property.photoUrls || []} />

      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">{property.title}</h1>
          <p className="text-gray-500 mt-1">{formatAddress(property)}</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-700">
            <span>{property.bedrooms} bedrooms</span>
            <span>{property.bathrooms} bathrooms</span>
            {property.squareFeet && <span>{property.squareFeet.toLocaleString()} sq ft</span>}
            <span className="capitalize">{property.propertyType}</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 w-full md:w-72 flex-shrink-0 space-y-4">
          <div>
            <p className="text-3xl font-bold text-blue-700">{formatCurrency(property.monthlyRent)}<span className="text-base font-normal text-gray-500">/mo</span></p>
            {property.securityDeposit && (
              <p className="text-sm text-gray-500 mt-1">Deposit: {formatCurrency(property.securityDeposit)}</p>
            )}
            <p className="text-sm text-gray-500">Available {formatDate(property.availableDate)}</p>
          </div>

          {role === 'renter' && property.status === 'available' && (
            <Link to={`/apply/${id}`}>
              <Button className="w-full">Apply now</Button>
            </Link>
          )}

          {user && role === 'renter' && (
            <Button
              variant="secondary"
              loading={saveLoading}
              onClick={handleSaveToggle}
              className="w-full"
            >
              {saved ? '♥ Saved' : '♡ Save'}
            </Button>
          )}

          {!user && (
            <Link to="/login">
              <Button variant="secondary" className="w-full">Sign in to apply</Button>
            </Link>
          )}
        </div>
      </div>

      {property.description && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">About this property</h2>
          <p className="text-gray-700 leading-relaxed whitespace-pre-line">{property.description}</p>
        </div>
      )}

      {amenities.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Amenities</h2>
          <div className="flex flex-wrap gap-2">
            {amenities.map(a => (
              <span key={a} className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700">{a}</span>
            ))}
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-gray-200">
        <Link to="/search" className="text-sm text-blue-700 hover:text-blue-800 font-medium">← Back to search</Link>
      </div>
    </div>
  )
}
