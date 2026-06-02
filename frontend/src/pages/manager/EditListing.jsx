import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getProperty, updateProperty, publishProperty, addPhotoUrl, removePhotoUrl } from '../../firebase/properties'
import { uploadPropertyPhoto, deletePropertyPhoto } from '../../firebase/storage'
import { propertySchema } from '../../utils/validators'
import { Input, Select, Textarea } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/EmptyState'
import { useAuth } from '../../hooks/useAuth'
import { useApp } from '../../hooks/useApp'

export function EditListing() {
  const { id } = useParams()
  const { user } = useAuth()
  const { addToast } = useApp()
  const navigate = useNavigate()
  const [property, setProperty] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({})

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(propertySchema),
  })

  useEffect(() => {
    getProperty(id).then(data => {
      setProperty(data)
      if (data) reset(data)
      setLoading(false)
    })
  }, [id, reset])

  async function onSubmit(data) {
    try {
      await updateProperty(id, data)
      addToast({ message: 'Listing updated.', type: 'success' })
    } catch {
      addToast({ message: 'Failed to save changes.', type: 'error' })
    }
  }

  async function handlePublish() {
    try {
      await publishProperty(id)
      setProperty(prev => ({ ...prev, status: 'available' }))
      addToast({ message: 'Listing published!', type: 'success' })
    } catch {
      addToast({ message: 'Failed to publish listing.', type: 'error' })
    }
  }

  async function handlePhotoUpload(e) {
    const files = Array.from(e.target.files || []).slice(0, 8 - (property?.photoUrls?.length || 0))
    setUploading(true)
    for (const file of files) {
      const { url } = await uploadPropertyPhoto(id, file, pct => {
        setUploadProgress(prev => ({ ...prev, [file.name]: pct }))
      })
      await addPhotoUrl(id, url)
      setProperty(prev => ({ ...prev, photoUrls: [...(prev?.photoUrls || []), url] }))
    }
    setUploading(false)
    setUploadProgress({})
    e.target.value = ''
  }

  async function handleRemovePhoto(url) {
    // Remove from Firestore first, then delete from Storage
    // Order matters: if Storage delete fails, the URL is already removed from the doc
    // (better to have an orphan file than a broken image reference)
    await removePhotoUrl(id, url)
    setProperty(prev => ({ ...prev, photoUrls: prev.photoUrls.filter(u => u !== url) }))
    try {
      // Extract the storage path from the download URL
      // Firebase Storage URLs contain the encoded path after "/o/"
      const pathMatch = url.match(/\/o\/(.+?)\?/)
      if (pathMatch) {
        const storagePath = decodeURIComponent(pathMatch[1])
        await deletePropertyPhoto(storagePath)
      }
    } catch {
      // Non-fatal: Firestore is already updated; orphaned storage files can be cleaned up later
    }
  }

  if (loading) return <div className="p-8 space-y-4"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-64 w-full" /></div>

  if (!property || property.managerId !== user.uid) {
    return <div className="p-8 text-center text-gray-500">Listing not found or you don't have permission.</div>
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Edit listing</h1>
        {property.status === 'draft' && (
          <Button onClick={handlePublish}>Publish listing</Button>
        )}
      </div>

      {/* Photo management */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Photos ({property.photoUrls?.length || 0}/8)</p>
        <div className="flex flex-wrap gap-2">
          {(property.photoUrls || []).map(url => (
            <div key={url} className="relative group h-24 w-24 rounded-lg overflow-hidden border border-gray-200">
              <img src={url} alt="" className="h-full w-full object-cover" />
              <button
                onClick={() => handleRemovePhoto(url)}
                className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs"
              >
                Remove
              </button>
            </div>
          ))}
          {(property.photoUrls?.length || 0) < 8 && (
            <label className="h-24 w-24 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer hover:border-blue-500 transition-colors">
              <span className="text-2xl text-gray-400">+</span>
              <input type="file" className="hidden" accept="image/*" multiple onChange={handlePhotoUpload} />
            </label>
          )}
        </div>
        {Object.entries(uploadProgress).map(([name, pct]) => (
          <p key={name} className="text-xs text-gray-500 mt-1">{name}: {pct}%</p>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Input label="Listing title" required error={errors.title?.message} {...register('title')} />
        <Textarea label="Description" required error={errors.description?.message} {...register('description')} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Property type" required error={errors.propertyType?.message} {...register('propertyType')}>
            <option value="apartment">Apartment</option>
            <option value="house">House</option>
            <option value="condo">Condo</option>
            <option value="townhouse">Townhouse</option>
          </Select>
          <Input label="Available date" type="date" required error={errors.availableDate?.message} {...register('availableDate')} />
        </div>

        <Input label="Street address" required error={errors.addressLine1?.message} {...register('addressLine1')} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Input label="City" required error={errors.city?.message} {...register('city')} />
          <Input label="State" required error={errors.state?.message} {...register('state')} />
          <Input label="ZIP code" required error={errors.zipCode?.message} {...register('zipCode')} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Input label="Bedrooms" type="number" required min={0} error={errors.bedrooms?.message} {...register('bedrooms')} />
          <Input label="Bathrooms" type="number" required min={0.5} step={0.5} error={errors.bathrooms?.message} {...register('bathrooms')} />
          <Input label="Square feet" type="number" error={errors.squareFeet?.message} {...register('squareFeet')} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Monthly rent ($)" type="number" required min={1} error={errors.monthlyRent?.message} {...register('monthlyRent')} />
          <Input label="Security deposit ($)" type="number" min={0} error={errors.securityDeposit?.message} {...register('securityDeposit')} />
        </div>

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
          <Button type="submit" loading={isSubmitting}>Save changes</Button>
          <Button type="button" variant="secondary" onClick={() => navigate('/manager/dashboard')}>Back</Button>
        </div>
      </form>
    </div>
  )
}
