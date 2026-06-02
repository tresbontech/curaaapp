// @vitest-environment node

vi.mock('../../firebase/config', () => ({ db: {} }))

vi.mock('firebase/firestore', () => ({
  collection:      vi.fn(() => 'mock-collection'),
  doc:             vi.fn(() => 'mock-doc-ref'),
  addDoc:          vi.fn(),
  deleteDoc:       vi.fn(),
  getDocs:         vi.fn(),
  query:           vi.fn(() => 'mock-query'),
  where:           vi.fn(() => 'mock-where'),
  orderBy:         vi.fn(() => 'mock-orderBy'),
  limit:           vi.fn(() => 'mock-limit'),
  onSnapshot:      vi.fn(() => vi.fn()),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
}))

import { saveProperty, unsaveProperty, subscribeToSavedProperties } from '../../firebase/savedProperties'
import { addDoc, deleteDoc, getDocs, onSnapshot } from 'firebase/firestore'

beforeEach(() => {
  vi.clearAllMocks()
})

// ─── saveProperty ─────────────────────────────────────────────────────────────

describe('saveProperty', () => {
  it('calls addDoc with userId, propertyId, and savedAt', async () => {
    addDoc.mockResolvedValue({})
    await saveProperty('user-1', 'prop-1')
    expect(addDoc).toHaveBeenCalledWith('mock-collection', expect.objectContaining({
      userId:     'user-1',
      propertyId: 'prop-1',
      savedAt:    'SERVER_TS',
    }))
  })
})

// ─── unsaveProperty ───────────────────────────────────────────────────────────

describe('unsaveProperty', () => {
  it('calls deleteDoc when the saved entry exists', async () => {
    getDocs.mockResolvedValue({
      empty: false,
      docs: [{ id: 'saved-1' }],
    })
    deleteDoc.mockResolvedValue(undefined)

    await unsaveProperty('user-1', 'prop-1')

    expect(deleteDoc).toHaveBeenCalledOnce()
  })

  it('does not call deleteDoc when the entry does not exist', async () => {
    getDocs.mockResolvedValue({ empty: true, docs: [] })

    await unsaveProperty('user-1', 'prop-not-saved')

    expect(deleteDoc).not.toHaveBeenCalled()
  })
})

// ─── subscribeToSavedProperties ───────────────────────────────────────────────

describe('subscribeToSavedProperties', () => {
  it('returns an unsubscribe function', () => {
    const unsub = vi.fn()
    onSnapshot.mockReturnValue(unsub)
    expect(subscribeToSavedProperties('user-1', vi.fn())).toBe(unsub)
  })

  it('maps snapshot docs and passes them to the callback', () => {
    onSnapshot.mockImplementation((_q, cb) => {
      cb({
        docs: [
          { id: 'saved-1', data: () => ({ userId: 'user-1', propertyId: 'prop-1' }) },
          { id: 'saved-2', data: () => ({ userId: 'user-1', propertyId: 'prop-2' }) },
        ],
      })
      return vi.fn()
    })

    const callback = vi.fn()
    subscribeToSavedProperties('user-1', callback)

    expect(callback).toHaveBeenCalledWith([
      { id: 'saved-1', userId: 'user-1', propertyId: 'prop-1' },
      { id: 'saved-2', userId: 'user-1', propertyId: 'prop-2' },
    ])
  })
})
