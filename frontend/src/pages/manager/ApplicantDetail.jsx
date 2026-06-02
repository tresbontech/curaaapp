import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getApplication, updateApplicationStatus } from '../../firebase/applications'
import { getProperty } from '../../firebase/properties'
import { StatusBadge } from '../../components/application/StatusBadge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Skeleton } from '../../components/ui/EmptyState'
import { useAuth } from '../../hooks/useAuth'
import { useApp } from '../../hooks/useApp'
import { formatCurrency, formatDate, formatPhoneNumber } from '../../utils/formatters'

export function ApplicantDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { addToast } = useApp()
  const [application, setApplication] = useState(null)
  const [property, setProperty] = useState(null)
  const [loading, setLoading] = useState(true)
  const [declineModalOpen, setDeclineModalOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    getApplication(id).then(async app => {
      setApplication(app)
      if (app) {
        const prop = await getProperty(app.propertyId)
        setProperty(prop)
      }
      setLoading(false)
    })
  }, [id])

  async function handleDecision(status) {
    setActionLoading(true)
    try {
      await updateApplicationStatus(id, status, user.uid)
      setApplication(prev => ({ ...prev, status }))
      setDeclineModalOpen(false)
      addToast({
        message: status === 'approved' ? 'Application approved.' : 'Application declined.',
        type: status === 'approved' ? 'success' : 'info',
      })
    } catch (err) {
      addToast({ message: err.message, type: 'error' })
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) return <div className="p-8 space-y-4"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-48 w-full" /></div>
  if (!application) return <div className="p-8 text-center text-gray-500">Application not found.</div>

  const isPending = application.status === 'pending'

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <Link to="/manager/inbox" className="text-sm text-blue-700 hover:text-blue-800">← Inbox</Link>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{application.fullName}</h1>
          <p className="text-gray-500">{property?.title || application.propertyId}</p>
          <p className="text-sm text-gray-500">Submitted {formatDate(application.submittedAt)}</p>
        </div>
        <StatusBadge status={application.status} />
      </div>

      {/* Decision buttons */}
      {isPending && (
        <div className="flex gap-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
          <Button onClick={() => handleDecision('approved')} loading={actionLoading}>
            Approve
          </Button>
          <Button variant="danger" onClick={() => setDeclineModalOpen(true)}>
            Decline
          </Button>
          <Link to={`/manager/messages/${id}`} className="ml-auto">
            <Button variant="secondary">Message applicant</Button>
          </Link>
        </div>
      )}

      {!isPending && application.status !== 'withdrawn' && (
        <Link to={`/manager/messages/${id}`}>
          <Button variant="secondary">View messages</Button>
        </Link>
      )}

      {/* Applicant details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Section title="Contact">
          <Field label="Email" value={application.email} />
          <Field label="Phone" value={formatPhoneNumber(application.phone)} />
        </Section>
        <Section title="Employment">
          <Field label="Status" value={application.employmentStatus} className="capitalize" />
          <Field label="Monthly income" value={formatCurrency(application.monthlyIncome)} />
        </Section>
        <Section title="Move-in details">
          <Field label="Move-in date" value={formatDate(application.moveInDate)} />
          <Field label="Additional occupants" value={application.additionalOccupants} />
          {application.petDetails && <Field label="Pets" value={application.petDetails} />}
        </Section>
      </div>

      {application.coverNote && (
        <div className="rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-medium text-gray-700 mb-2">Cover note</p>
          <p className="text-sm text-gray-700 whitespace-pre-line">{application.coverNote}</p>
        </div>
      )}

      {/* Decline confirmation */}
      <Modal open={declineModalOpen} onClose={() => setDeclineModalOpen(false)} title="Decline application">
        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to decline {application.fullName}'s application? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <Button variant="danger" loading={actionLoading} onClick={() => handleDecision('declined')}>
            Confirm decline
          </Button>
          <Button variant="secondary" onClick={() => setDeclineModalOpen(false)}>Cancel</Button>
        </div>
      </Modal>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div className="rounded-xl border border-gray-200 p-5">
      <p className="text-sm font-semibold text-gray-700 mb-3">{title}</p>
      <dl className="space-y-2">{children}</dl>
    </div>
  )
}

function Field({ label, value, className = '' }) {
  return (
    <div className="flex justify-between text-sm">
      <dt className="text-gray-500">{label}</dt>
      <dd className={`text-gray-900 font-medium text-right ${className}`}>{value ?? '—'}</dd>
    </div>
  )
}
