// @vitest-environment node

import { propertySchema, applicationSchema, messageSchema } from '../../utils/validators'

// ─── Shared valid fixtures ────────────────────────────────────────────────────

const validProperty = {
  title: 'Modern 2BR Apartment in Downtown Austin',
  description: 'A beautifully renovated apartment with modern amenities, hardwood floors, and great natural light.',
  propertyType: 'apartment',
  addressLine1: '123 Main St',
  city: 'Austin',
  state: 'TX',
  zipCode: '78701',
  bedrooms: 2,
  bathrooms: 1,
  monthlyRent: 1500,
  availableDate: '2024-08-01',
  petFriendly: false,
  parkingAvailable: true,
  laundryAvailable: false,
}

const validApplication = {
  phone: '5125551234',
  employmentStatus: 'employed',
  monthlyIncome: 5000,
  moveInDate: '2024-09-01',
  additionalOccupants: 0,
}

// ─── propertySchema ───────────────────────────────────────────────────────────

describe('propertySchema', () => {
  it('accepts a fully valid property', () => {
    expect(propertySchema.safeParse(validProperty).success).toBe(true)
  })

  it('accepts an optional squareFeet field', () => {
    expect(propertySchema.safeParse({ ...validProperty, squareFeet: 850 }).success).toBe(true)
  })

  it('rejects a title shorter than 10 characters', () => {
    const result = propertySchema.safeParse({ ...validProperty, title: 'Short' })
    expect(result.success).toBe(false)
    expect(result.error.issues[0].message).toMatch(/10 characters/)
  })

  it('rejects a description shorter than 30 characters', () => {
    const result = propertySchema.safeParse({ ...validProperty, description: 'Too short' })
    expect(result.success).toBe(false)
  })

  it('rejects an invalid propertyType enum value', () => {
    const result = propertySchema.safeParse({ ...validProperty, propertyType: 'studio' })
    expect(result.success).toBe(false)
  })

  it('accepts all four valid propertyType values', () => {
    for (const type of ['apartment', 'house', 'condo', 'townhouse']) {
      expect(propertySchema.safeParse({ ...validProperty, propertyType: type }).success).toBe(true)
    }
  })

  it('rejects a 4-digit ZIP code', () => {
    const result = propertySchema.safeParse({ ...validProperty, zipCode: '7870' })
    expect(result.success).toBe(false)
  })

  it('accepts a standard 5-digit ZIP code', () => {
    expect(propertySchema.safeParse({ ...validProperty, zipCode: '90210' }).success).toBe(true)
  })

  it('accepts ZIP+4 format', () => {
    expect(propertySchema.safeParse({ ...validProperty, zipCode: '78701-1234' }).success).toBe(true)
  })

  it('rejects letters in ZIP code', () => {
    const result = propertySchema.safeParse({ ...validProperty, zipCode: 'AB123' })
    expect(result.success).toBe(false)
  })

  it('rejects monthlyRent of 0', () => {
    const result = propertySchema.safeParse({ ...validProperty, monthlyRent: 0 })
    expect(result.success).toBe(false)
  })

  it('coerces string bedrooms to a number', () => {
    const result = propertySchema.safeParse({ ...validProperty, bedrooms: '2' })
    expect(result.success).toBe(true)
    expect(result.data.bedrooms).toBe(2)
  })

  it('coerces string monthlyRent to a number', () => {
    const result = propertySchema.safeParse({ ...validProperty, monthlyRent: '1500' })
    expect(result.success).toBe(true)
    expect(result.data.monthlyRent).toBe(1500)
  })

  it('defaults petFriendly to false when omitted', () => {
    const { petFriendly: _, ...withoutFlag } = validProperty
    const result = propertySchema.safeParse(withoutFlag)
    expect(result.success).toBe(true)
    expect(result.data.petFriendly).toBe(false)
  })
})

// ─── applicationSchema ────────────────────────────────────────────────────────

describe('applicationSchema', () => {
  it('accepts a fully valid application', () => {
    expect(applicationSchema.safeParse(validApplication).success).toBe(true)
  })

  it('accepts an optional coverNote within 1000 characters', () => {
    const result = applicationSchema.safeParse({ ...validApplication, coverNote: 'Great tenant, very tidy.' })
    expect(result.success).toBe(true)
  })

  it('rejects a coverNote exceeding 1000 characters', () => {
    const result = applicationSchema.safeParse({ ...validApplication, coverNote: 'x'.repeat(1001) })
    expect(result.success).toBe(false)
    expect(result.error.issues[0].message).toMatch(/too long/)
  })

  it('rejects a phone number shorter than 10 characters', () => {
    const result = applicationSchema.safeParse({ ...validApplication, phone: '123' })
    expect(result.success).toBe(false)
  })

  it('rejects an invalid employmentStatus enum value', () => {
    const result = applicationSchema.safeParse({ ...validApplication, employmentStatus: 'freelance' })
    expect(result.success).toBe(false)
  })

  it('accepts all five valid employmentStatus values', () => {
    for (const status of ['employed', 'self-employed', 'unemployed', 'student', 'retired']) {
      expect(applicationSchema.safeParse({ ...validApplication, employmentStatus: status }).success).toBe(true)
    }
  })

  it('rejects negative monthlyIncome', () => {
    const result = applicationSchema.safeParse({ ...validApplication, monthlyIncome: -100 })
    expect(result.success).toBe(false)
  })

  it('defaults additionalOccupants to 0 when omitted', () => {
    const { additionalOccupants: _, ...withoutOccupants } = validApplication
    const result = applicationSchema.safeParse(withoutOccupants)
    expect(result.success).toBe(true)
    expect(result.data.additionalOccupants).toBe(0)
  })
})

// ─── messageSchema ────────────────────────────────────────────────────────────

describe('messageSchema', () => {
  it('accepts a valid message body', () => {
    expect(messageSchema.safeParse({ body: 'Is the apartment still available?' }).success).toBe(true)
  })

  it('rejects an empty body', () => {
    const result = messageSchema.safeParse({ body: '' })
    expect(result.success).toBe(false)
    expect(result.error.issues[0].message).toMatch(/empty/)
  })

  it('rejects a body exceeding 2000 characters', () => {
    const result = messageSchema.safeParse({ body: 'x'.repeat(2001) })
    expect(result.success).toBe(false)
    expect(result.error.issues[0].message).toMatch(/too long/)
  })

  it('accepts a body at the 2000-character limit', () => {
    expect(messageSchema.safeParse({ body: 'x'.repeat(2000) }).success).toBe(true)
  })
})
