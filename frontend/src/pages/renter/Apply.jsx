import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getProperty } from '../../firebase/properties'
import { submitApplication } from '../../firebase/applications'
import { applicationSchema } from '../../utils/validators'
import { Input, Select, Textarea } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { useApp } from '../../hooks/useApp'
import { formatCurrency } from '../../utils/formatters'

export function Apply() {
  const { propertyId } = useParams()
  const { user, profile } = useAuth()
  const { addToast } = useApp()
  const navigate = useNavigate()
  const [property, setProperty] = useState(null)
  const [propertyLoading, setPropertyLoading] = useState(true)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      phone: profile?.phone || '',
      employmentStatus: profile?.employmentStatus || 'employed',
      monthlyIncome: profile?.monthlyIncome || '',
      additionalOccupants: 0,
    },
  })

  useEffect(() => {
    getProperty(propertyId)
      .then(data => { setProperty(data); setPropertyLoading(false) })
      .catch(() => setPropertyLoading(false))
  }, [propertyId])

  async function onSubmit(data) {
    if (!property) return
    try {
      await submitApplication(propertyId, property.managerId, user.uid, {
        ...data,
        fullName: profile?.fullName || user.displayName || '',
        email: user.email,
      })
      addToast({ message: 'Application submitted!', type: 'success' })
      navigate('/applications')
    } catch (err) {
      addToast({ message: 'Failed to submit application. Please try again.', type: 'error' })
    }
  }

  if (propertyLoading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-700 border-t-transparent" /></div>
  }

  if (!property) {
    return <div className="p-8 text-center text-gray-500">Property not found.</div>
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 space-y-8">
      {/* Property summary */}
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm text-gray-500">Applying for</p>
        <p className="font-semibold text-gray-900">{property.title}</p>
        <p className="text-sm text-gray-500">{property.city}, {property.state} · {formatCurrency(property.monthlyRent)}/mo</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Your application</h1>

        <Textarea
          label="Cover note"
          placeholder="Tell the property manager a bit about yourself and why you're interested in this property."
          hint="Optional, but recommended"
          {...register('coverNote')}
          error={errors.coverNote?.message}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Phone number"
            type="tel"
            required
            placeholder="(555) 000-0000"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="Desired move-in date"
            type="date"
            required
            error={errors.moveInDate?.message}
            {...register('moveInDate')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Employment status"
            required
            error={errors.employmentStatus?.message}
            {...register('employmentStatus')}
          >
            <option value="employed">Employed</option>
            <option value="self-employed">Self-employed</option>
            <option value="student">Student</option>
            <option value="retired">Retired</option>
            <option value="unemployed">Unemployed</option>
          </Select>
          <Input
            label="Monthly income"
            type="number"
            required
            placeholder="5000"
            min={0}
            hint="Gross monthly income before taxes"
            error={errors.monthlyIncome?.message}
            {...register('monthlyIncome')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Additional occupants"
            type="number"
            min={0}
            max={20}
            error={errors.additionalOccupants?.message}
            {...register('additionalOccupants')}
          />
          <Input
            label="Pet details"
            placeholder="e.g. 1 cat, 8 lbs"
            hint="Leave blank if no pets"
            error={errors.petDetails?.message}
            {...register('petDetails')}
          />
        </div>

        <div className="pt-4 border-t border-gray-200 flex gap-3">
          <Button type="submit" loading={isSubmitting} size="lg">
            Submit application
          </Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate(-1)}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
