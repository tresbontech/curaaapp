import { render, screen } from '@testing-library/react'
import { StatusBadge } from '../../../components/application/StatusBadge'

const knownStatuses = [
  { status: 'pending',     label: 'Pending' },
  { status: 'approved',    label: 'Approved' },
  { status: 'declined',    label: 'Declined' },
  { status: 'withdrawn',   label: 'Withdrawn' },
  { status: 'draft',       label: 'Draft' },
  { status: 'available',   label: 'Available' },
  { status: 'rented',      label: 'Rented' },
  { status: 'maintenance', label: 'Maintenance' },
]

describe('StatusBadge', () => {
  it.each(knownStatuses)('renders the "$label" label for status "$status"', ({ status, label }) => {
    render(<StatusBadge status={status} />)
    expect(screen.getByText(label)).toBeInTheDocument()
  })

  it('renders an unknown status value as-is', () => {
    render(<StatusBadge status="custom-status" />)
    expect(screen.getByText('custom-status')).toBeInTheDocument()
  })

  it('renders a span element', () => {
    const { container } = render(<StatusBadge status="pending" />)
    expect(container.querySelector('span')).toBeInTheDocument()
  })

  it('applies amber classes for pending status', () => {
    const { container } = render(<StatusBadge status="pending" />)
    expect(container.querySelector('span')).toHaveClass('bg-amber-100', 'text-amber-800')
  })

  it('applies green classes for approved status', () => {
    const { container } = render(<StatusBadge status="approved" />)
    expect(container.querySelector('span')).toHaveClass('bg-green-100', 'text-green-800')
  })

  it('applies rose classes for declined status', () => {
    const { container } = render(<StatusBadge status="declined" />)
    expect(container.querySelector('span')).toHaveClass('bg-rose-100', 'text-rose-800')
  })
})
