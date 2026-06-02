import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createProperty, addPhotoUrl } from '../../firebase/properties'
import { uploadPropertyPhoto } from '../../firebase/storage'
import { propertySchema } from '../../utils/validators'
import { Input, Select, Textarea } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { useApp } from '../../hooks/useApp'

export function CreateListing() {
  const { user } = useAuth()
  const { addToast } = useApp()
  const navigate = useNavigate()
  const [photos, setPhotos] = useState([])
  const [uploadProgress, setUploadProgress] = useState({})
  const [uploading, setUploading] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(propertySchema),
    defaultValues: { petFriendly: false, parkingAvailable: false, laundryAvailable: false },
  })

  async function handlePhotoUpload(e, propertyId) {
    const files = Array.from(e.target.files || []).slice(0, 8 - photos.length)
    setUploading(true)
    for (const file of files) {
      const { url } = await uploadPropertyPhoto(propertyId, file, pct => {
        setUploadProgress(prev => ({ ...prev, [file.name]: pct }))
      })
      await addPhotoUrl(propertyId, url)
      setPhotos(prev => [...prev, url])
    }
    setUploading(false)
    setUploadProgress({})
  }

  async function onSubmit(data) {
    try {
      const propertyId = await createProperty(user.uid, data)
      addToast({ message: 'Listing created as draft.', type: 'success' })
      navigate(`/manager/listings/${propertyId}/edit`)
    } catch {
      addToast({ message: 'Failed to create listing.', type: 'error' })
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">New listing</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Input label="Listing title" required placeholder="Bright 2BR apartment in downtown Austin" error={errors.title?.message} {...register('title')} />

        <Textarea label="Description" required placeholder="Describe the property, neighborhood, what's nearby…" error={errors.description?.message} {...register('description')} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Property type" required error={errors.propertyType?.message} {...register('propertyType')}>
            <option value="">Select type</option>
            <option value="apartment">Apartment</option>
            <option value="house">House</option>
            <option value="condo">Condo</option>
            <option value="townhouse">Townhouse</option>
          </Select>
          <Input label="Available date" type="date" required error={errors.availableDate?.message} {...register('availableDate')} />
        </div>

        <h2 className="text-base font-semibold text-gray-900 pt-2">Address</h2>
        <Input label="Street address" required placeholder="123 Main St" error={errors.addressLine1?.message} {...register('addressLine1')} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Input label="City" required error={errors.city?.message} {...register('city')} />
          <Input label="State" required placeholder="TX" error={errors.state?.message} {...register('state')} />
          <Input label="ZIP code" required placeholder="78701" error={errors.zipCode?.message} {...register('zipCode')} />
        </div>

        <h2 className="text-base font-semibold text-gray-900 pt-2">Details & pricing</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Input label="Bedrooms" type="number" required min={0} error={errors.bedrooms?.message} {...register('bedrooms')} />
          <Input label="Bathrooms" type="number" required min={0.5} step={0.5} error={errors.bathrooms?.message} {...register('bathrooms')} />
          <Input label="Square feet" type="number" min={100} error={errors.squareFeet?.message} {...register('squareFeet')} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Monthly rent ($)" type="number" required min={1} error={errors.monthlyRent?.message} {...register('monthlyRent')} />
          <Input label="Security deposit ($)" type="number" min={0} error={errors.securityDeposit?.message} {...register('securityDeposit')} />
        </div>

        <h2 className="text-base font-semibold text-gray-900 pt-2">Amenities</h2>
        <div className="flex flex-wrap gap-4">
          {[
            { name: 'petFriendly', label: 'Pet friendly' },
            { name: 'parkingAvailable', label: 'Parking' },
            { name: 'laundryAvailable', label: 'Laundry' },
          ].map(a => (
            <label key={a.name} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" className="rounded border-gray-300" {...register(a.name)} />
              {a.label}
            </label>
          ))}
        </div>

        <div className="pt-4 border-t border-gray-200 flex gap-3">
          <Button type="submit" loading={isSubmitting} size="lg">Save draft</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate('/manager/dashboard')}>Cancel</Button>
        </div>
      </form>
    </div>
  )
}
