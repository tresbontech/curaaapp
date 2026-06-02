// @vitest-environment node

import { formatCurrency, formatDate, formatRelativeDate, formatAddress, formatPhoneNumber } from '../../utils/formatters'

describe('formatCurrency', () => {
  it('returns em-dash for null', () => {
    expect(formatCurrency(null)).toBe('—')
  })

  it('returns em-dash for undefined', () => {
    expect(formatCurrency(undefined)).toBe('—')
  })

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe('$0')
  })

  it('formats a typical rent amount', () => {
    expect(formatCurrency(1500)).toBe('$1,500')
  })

  it('formats a large amount with comma separator', () => {
    expect(formatCurrency(10000)).toBe('$10,000')
  })

  it('strips decimal cents due to maximumFractionDigits:0', () => {
    expect(formatCurrency(1500.75)).toBe('$1,501')
  })
})

describe('formatDate', () => {
  it('returns em-dash for null', () => {
    expect(formatDate(null)).toBe('—')
  })

  it('returns em-dash for undefined', () => {
    expect(formatDate(undefined)).toBe('—')
  })

  it('formats a Firestore-like timestamp (has toDate)', () => {
    const ts = { toDate: () => new Date(2024, 0, 15, 12, 0, 0) } // Jan 15, 2024 noon
    const result = formatDate(ts)
    expect(result).toMatch(/Jan/)
    expect(result).toMatch(/15/)
    expect(result).toMatch(/2024/)
  })

  it('formats a plain JS Date', () => {
    const result = formatDate(new Date(2024, 5, 1, 12, 0, 0)) // June 1, 2024 noon
    expect(result).toMatch(/Jun/)
    expect(result).toMatch(/2024/)
  })

  it('formats an ISO string', () => {
    // Use noon to avoid UTC vs local-time boundary ambiguity
    const result = formatDate('2024-03-15T12:00:00')
    expect(result).toMatch(/Mar/)
    expect(result).toMatch(/2024/)
  })
})

describe('formatRelativeDate', () => {
  it('returns em-dash for null', () => {
    expect(formatRelativeDate(null)).toBe('—')
  })

  it('returns "just now" for timestamps < 1 minute ago', () => {
    const ts = { toDate: () => new Date(Date.now() - 30_000) }
    expect(formatRelativeDate(ts)).toBe('just now')
  })

  it('returns minutes ago for timestamps < 1 hour', () => {
    const ts = { toDate: () => new Date(Date.now() - 5 * 60_000) }
    expect(formatRelativeDate(ts)).toBe('5m ago')
  })

  it('returns hours ago for timestamps < 24 hours', () => {
    const ts = { toDate: () => new Date(Date.now() - 3 * 3_600_000) }
    expect(formatRelativeDate(ts)).toBe('3h ago')
  })

  it('returns days ago for timestamps < 7 days', () => {
    const ts = { toDate: () => new Date(Date.now() - 2 * 86_400_000) }
    expect(formatRelativeDate(ts)).toBe('2d ago')
  })

  it('falls back to formatted date for timestamps >= 7 days', () => {
    const ts = { toDate: () => new Date(Date.now() - 8 * 86_400_000) }
    const result = formatRelativeDate(ts)
    // Should look like a real date (e.g. "Jun 1, 2024"), not a relative label
    expect(result).toMatch(/\d{4}/)
    expect(result).not.toMatch(/ago/)
  })
})

describe('formatAddress', () => {
  it('joins all four fields with commas', () => {
    expect(
      formatAddress({ addressLine1: '123 Main St', city: 'Austin', state: 'TX', zipCode: '78701' })
    ).toBe('123 Main St, Austin, TX, 78701')
  })

  it('skips falsy fields gracefully', () => {
    expect(formatAddress({ city: 'Austin', state: 'TX' })).toBe('Austin, TX')
  })

  it('returns empty string for an empty object', () => {
    expect(formatAddress({})).toBe('')
  })

  it('returns empty string when called with no argument', () => {
    expect(formatAddress()).toBe('')
  })
})

describe('formatPhoneNumber', () => {
  it('formats a plain 10-digit string', () => {
    expect(formatPhoneNumber('5125551234')).toBe('(512) 555-1234')
  })

  it('strips non-digit characters before formatting', () => {
    expect(formatPhoneNumber('512-555-1234')).toBe('(512) 555-1234')
  })

  it('returns the original value when not exactly 10 digits', () => {
    expect(formatPhoneNumber('12345')).toBe('12345')
  })

  it('returns null unchanged when called with null', () => {
    expect(formatPhoneNumber(null)).toBeNull()
  })
})
