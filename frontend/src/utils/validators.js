import { z } from 'zod'

export const propertySchema = z.object({
  title: z.string().min(10, 'Title must be at least 10 characters').max(120, 'Title too long'),
  description: z.string().min(30, 'Description must be at least 30 characters').max(2000),
  propertyType: z.enum(['apartment', 'house', 'condo', 'townhouse']),
  addressLine1: z.string().min(5, 'Address is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  zipCode: z.string().regex(/^\d{5}(-\d{4})?$/, 'Enter a valid ZIP code'),
  bedrooms: z.coerce.number().int().min(0).max(20),
  bathrooms: z.coerce.number().min(0.5).max(20),
  squareFeet: z.coerce.number().int().min(100).max(50000).optional(),
  monthlyRent: z.coerce.number().min(1, 'Rent is required').max(100000),
  securityDeposit: z.coerce.number().min(0).optional(),
  availableDate: z.string().min(1, 'Available date is required'),
  petFriendly: z.boolean().default(false),
  parkingAvailable: z.boolean().default(false),
  laundryAvailable: z.boolean().default(false),
})

export const applicationSchema = z.object({
  coverNote: z.string().max(1000, 'Cover note is too long').optional(),
  phone: z.string().min(10, 'Phone number is required'),
  employmentStatus: z.enum(['employed', 'self-employed', 'unemployed', 'student', 'retired']),
  monthlyIncome: z.coerce.number().min(0, 'Monthly income is required'),
  moveInDate: z.string().min(1, 'Move-in date is required'),
  additionalOccupants: z.coerce.number().int().min(0).max(20).default(0),
  petDetails: z.string().max(500).optional(),
})

export const messageSchema = z.object({
  body: z.string().min(1, 'Message cannot be empty').max(2000, 'Message is too long'),
})
