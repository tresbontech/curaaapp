import { render, screen } from '@testing-library/react'
import { EmptyState, Skeleton, CardSkeleton } from '../../../components/ui/EmptyState'

describe('EmptyState', () => {
  it('renders the title', () => {
    render(<EmptyState title="No properties found" />)
    expect(screen.getByText('No properties found')).toBeInTheDocument()
  })

  it('renders a message when provided', () => {
    render(<EmptyState title="Empty" message="Try adjusting your filters." />)
    expect(screen.getByText('Try adjusting your filters.')).toBeInTheDocument()
  })

  it('does not render a message element when omitted', () => {
    render(<EmptyState title="Empty" />)
    expect(screen.queryByRole('paragraph')).toBeNull()
  })

  it('renders an action slot when provided', () => {
    render(<EmptyState title="Empty" action={<button>Add listing</button>} />)
    expect(screen.getByRole('button', { name: 'Add listing' })).toBeInTheDocument()
  })

  it('renders the icon slot when provided', () => {
    render(<EmptyState title="Empty" icon={<span data-testid="custom-icon" />} />)
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument()
  })

  it('does not render the icon wrapper when icon is omitted', () => {
    const { container } = render(<EmptyState title="Empty" />)
    expect(container.querySelector('.rounded-full')).toBeNull()
  })
})

describe('Skeleton', () => {
  it('renders with the animate-pulse class', () => {
    const { container } = render(<Skeleton />)
    expect(container.firstChild).toHaveClass('animate-pulse')
  })

  it('applies a custom className alongside the base classes', () => {
    const { container } = render(<Skeleton className="h-4 w-full" />)
    expect(container.firstChild).toHaveClass('animate-pulse', 'h-4', 'w-full')
  })

  it('has aria-hidden for accessibility', () => {
    const { container } = render(<Skeleton />)
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('CardSkeleton', () => {
  it('renders without crashing', () => {
    const { container } = render(<CardSkeleton />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('contains multiple Skeleton placeholders', () => {
    const { container } = render(<CardSkeleton />)
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(1)
  })
})
