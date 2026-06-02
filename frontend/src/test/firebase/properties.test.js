// @vitest-environment node

vi.mock('../../firebase/config', () => ({ db: {} }))

vi.mock('firebase/firestore', () => ({
  collection:      vi.fn(() => 'mock-collection'),
  doc:             vi.fn(() => 'mock-doc-ref'),
  addDoc:          vi.fn(),
  getDoc:          vi.fn(),
  getDocs:         vi.fn(),
  updateDoc:       vi.fn(),
  arrayUnion:      vi.fn((url) => ({ _arrayUnion: url })),
  arrayRemove:     vi.fn((url) => ({ _arrayRemove: url })),
  query:           vi.fn(() => 'mock-query'),
  where:           vi.fn(() => 'mock-where'),
  orderBy:         vi.fn(() => 'mock-orderBy'),
  limit:           vi.fn(() => 'mock-limit'),
  onSnapshot:      vi.fn(() => vi.fn()),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
}))

import {
  createProperty,
  getProperty,
  updateProperty,
  publishProperty,
  searchProperties,
  addPhotoUrl,
  removePhotoUrl,
  subscribeToManagerProperties,
  subscribeToProperty,
} from '../../firebase/properties'

import { addDoc, getDoc, getDocs, updateDoc, onSnapshot, where, limit } from 'firebase/firestore'

beforeEach(() => {
  vi.clearAllMocks()
})

// ─── createProperty ───────────────────────────────────────────────────────────

describe('createProperty', () => {
  it('returns the new document id', async () => {
    addDoc.mockResolvedValue({ id: 'prop-new' })
    const id = await createProperty('mgr-1', { title: 'Test', monthlyRent: 1200 })
    expect(id).toBe('prop-new')
  })

  it('adds managerId, status:draft, and empty photoUrls', async () => {
    addDoc.mockResolvedValue({ id: 'prop-new' })
    await createProperty('mgr-1', { title: 'Test', monthlyRent: 1200 })
    expect(addDoc).toHaveBeenCalledWith('mock-collection', expect.objectContaining({
      managerId: 'mgr-1',
      status:    'draft',
      photoUrls: [],
    }))
  })
})

// ─── getProperty ─────────────────────────────────────────────────────────────

describe('getProperty', () => {
  it('returns null when the document does not exist', async () => {
    getDoc.mockResolvedValue({ exists: () => false })
    expect(await getProperty('non-existent')).toBeNull()
  })

  it('returns data merged with id when the document exists', async () => {
    getDoc.mockResolvedValue({
      exists: () => true,
      id: 'prop-1',
      data: () => ({ title: 'Nice Apartment', status: 'available' }),
    })
    const result = await getProperty('prop-1')
    expect(result).toEqual({ id: 'prop-1', title: 'Nice Apartment', status: 'available' })
  })
})

// ─── updateProperty ───────────────────────────────────────────────────────────

describe('updateProperty', () => {
  it('calls updateDoc with provided data plus updatedAt', async () => {
    updateDoc.mockResolvedValue(undefined)
    await updateProperty('prop-1', { title: 'Updated Title' })
    expect(updateDoc).toHaveBeenCalledWith('mock-doc-ref', expect.objectContaining({
      title:     'Updated Title',
      updatedAt: 'SERVER_TS',
    }))
  })
})

// ─── publishProperty ─────────────────────────────────────────────────────────

describe('publishProperty', () => {
  it('sets status to "available"', async () => {
    updateDoc.mockResolvedValue(undefined)
    await publishProperty('prop-1')
    expect(updateDoc).toHaveBeenCalledWith('mock-doc-ref', expect.objectContaining({
      status: 'available',
    }))
  })
})

// ─── searchProperties ─────────────────────────────────────────────────────────

describe('searchProperties', () => {
  beforeEach(() => {
    getDocs.mockResolvedValue({
      docs: [
        { id: 'p1', data: () => ({ title: 'Apartment A', status: 'available' }) },
        { id: 'p2', data: () => ({ title: 'Apartment B', status: 'available' }) },
      ],
    })
  })

  it('always filters by status = available', async () => {
    await searchProperties({})
    expect(where).toHaveBeenCalledWith('status', '==', 'available')
  })

  it('adds a city filter when city is provided', async () => {
    await searchProperties({ city: 'Austin' })
    expect(where).toHaveBeenCalledWith('city', '==', 'Austin')
  })

  it('does not add a city filter when city is omitted', async () => {
    await searchProperties({})
    const whereCalls = where.mock.calls
    expect(whereCalls.every(([field]) => field !== 'city')).toBe(true)
  })

  it('adds bedrooms filter when bedrooms is provided', async () => {
    await searchProperties({ bedrooms: 2 })
    expect(where).toHaveBeenCalledWith('bedrooms', '==', 2)
  })

  it('adds minRent filter when minRent is provided', async () => {
    await searchProperties({ minRent: 1000 })
    expect(where).toHaveBeenCalledWith('monthlyRent', '>=', 1000)
  })

  it('adds maxRent filter when maxRent is provided', async () => {
    await searchProperties({ maxRent: 2000 })
    expect(where).toHaveBeenCalledWith('monthlyRent', '<=', 2000)
  })

  it('enforces a page-size limit', async () => {
    await searchProperties({})
    expect(limit).toHaveBeenCalledWith(20)
  })

  it('returns mapped documents with id included', async () => {
    const results = await searchProperties({})
    expect(results).toEqual([
      { id: 'p1', title: 'Apartment A', status: 'available' },
      { id: 'p2', title: 'Apartment B', status: 'available' },
    ])
  })
})

// ─── addPhotoUrl / removePhotoUrl ─────────────────────────────────────────────

describe('addPhotoUrl', () => {
  it('calls updateDoc with arrayUnion for the photo URL', async () => {
    updateDoc.mockResolvedValue(undefined)
    await addPhotoUrl('prop-1', 'https://example.com/photo.jpg')
    expect(updateDoc).toHaveBeenCalledWith('mock-doc-ref', expect.objectContaining({
      photoUrls: { _arrayUnion: 'https://example.com/photo.jpg' },
    }))
  })
})

describe('removePhotoUrl', () => {
  it('calls updateDoc with arrayRemove for the photo URL', async () => {
    updateDoc.mockResolvedValue(undefined)
    await removePhotoUrl('prop-1', 'https://example.com/photo.jpg')
    expect(updateDoc).toHaveBeenCalledWith('mock-doc-ref', expect.objectContaining({
      photoUrls: { _arrayRemove: 'https://example.com/photo.jpg' },
    }))
  })
})

// ─── subscriptions ────────────────────────────────────────────────────────────

describe('subscribeToManagerProperties', () => {
  it('returns an unsubscribe function', () => {
    const unsub = vi.fn()
    onSnapshot.mockReturnValue(unsub)
    expect(subscribeToManagerProperties('mgr-1', vi.fn())).toBe(unsub)
  })
})

describe('subscribeToProperty', () => {
  it('calls the callback with null when the document does not exist', () => {
    onSnapshot.mockImplementation((_ref, cb) => {
      cb({ exists: () => false })
      return vi.fn()
    })
    const callback = vi.fn()
    subscribeToProperty('prop-1', callback)
    expect(callback).toHaveBeenCalledWith(null)
  })

  it('calls the callback with the property data when the document exists', () => {
    onSnapshot.mockImplementation((_ref, cb) => {
      cb({ exists: () => true, id: 'prop-1', data: () => ({ title: 'Nice Apt' }) })
      return vi.fn()
    })
    const callback = vi.fn()
    subscribeToProperty('prop-1', callback)
    expect(callback).toHaveBeenCalledWith({ id: 'prop-1', title: 'Nice Apt' })
  })
})
