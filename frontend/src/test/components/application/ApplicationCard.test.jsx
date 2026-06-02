import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ApplicationCard } from '../../../components/application/ApplicationCard'

const baseApplication = {
  id: 'app-1',
  propertyId: 'prop-1',
  status: 'pending',
  fullName: 'Jane Doe',
  monthlyIncome: 5000,
  submittedAt: { toDate: () => new Date(2024, 5, 1, 12, 0, 0) }, // June 1, 2024
}

function wrap(ui) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('ApplicationCard', () => {
  it('renders the propertyTitle when provided', () => {
    wrap(<ApplicationCard application={baseApplication} propertyTitle="Modern Apartment" viewerRole="renter" />)
    expect(screen.getByText('Modern Apartment')).toBeInTheDocument()
  })

  it('falls back to propertyId when no propertyTitle is given', () => {
    wrap(<ApplicationCard application={baseApplication} viewerRole="renter" />)
    expect(screen.getByText('prop-1')).toBeInTheDocument()
  })

  it('renders a StatusBadge for the current status', () => {
    wrap(<ApplicationCard application={baseApplication} propertyTitle="Apt" viewerRole="renter" />)
    expect(screen.getByText('Pending')).toBeInTheDocument()
  })

  it('renders the submission date', () => {
    wrap(<ApplicationCard application={baseApplication} propertyTitle="Apt" viewerRole="renter" />)
    expect(screen.getByText(/Submitted/)).toBeInTheDocument()
  })

  it('shows the applicant full name for a manager viewer', () => {
    wrap(<ApplicationCard application={baseApplication} propertyTitle="Apt" viewerRole="manager" />)
    expect(screen.getByText('Jane Doe')).toBeInTheDocument()
  })

  it('hides the applicant full name for a renter viewer', () => {
    wrap(<ApplicationCard application={baseApplication} propertyTitle="Apt" viewerRole="renter" />)
    expect(screen.queryByText('Jane Doe')).toBeNull()
  })

  it('link points to the manager applicant detail route for manager viewer', () => {
    wrap(<ApplicationCard application={baseApplication} propertyTitle="Apt" viewerRole="manager" />)
    expect(screen.getByRole('link', { name: /View/ })).toHaveAttribute('href', '/manager/applications/app-1')
  })

  it('link points to the renter application detail route for renter viewer', () => {
    wrap(<ApplicationCard application={baseApplication} propertyTitle="Apt" viewerRole="renter" />)
    expect(screen.getByRole('link', { name: /View/ })).toHaveAttribute('href', '/applications/app-1')
  })

  it('renders formatted monthly income when present', () => {
    wrap(<ApplicationCard application={baseApplication} propertyTitle="Apt" viewerRole="renter" />)
    expect(screen.getByText(/\$5,000/)).toBeInTheDocument()
  })

  it('does not render income line when monthlyIncome is absent', () => {
    const { monthlyIncome: _, ...withoutIncome } = baseApplication
    wrap(<ApplicationCard application={withoutIncome} propertyTitle="Apt" viewerRole="renter" />)
    expect(screen.queryByText(/Income:/)).toBeNull()
  })

  it('renders all four known statuses correctly', () => {
    for (const [status, label] of [
      ['pending', 'Pending'],
      ['approved', 'Approved'],
      ['declined', 'Declined'],
      ['withdrawn', 'Withdrawn'],
    ]) {
      const { unmount } = wrap(
        <ApplicationCard
          application={{ ...baseApplication, status }}
          propertyTitle="Apt"
          viewerRole="renter"
        />
      )
      expect(screen.getByText(label)).toBeInTheDocument()
      unmount()
    }
  })
})
