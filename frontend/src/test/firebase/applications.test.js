// @vitest-environment node

vi.mock('../../firebase/config', () => ({ db: {} }))

vi.mock('firebase/firestore', () => ({
  collection:      vi.fn(() => 'mock-collection'),
  doc:             vi.fn(() => 'mock-doc-ref'),
  addDoc:          vi.fn(),
  getDoc:          vi.fn(),
  updateDoc:       vi.fn(),
  runTransaction:  vi.fn(),
  query:           vi.fn(() => 'mock-query'),
  where:           vi.fn(() => 'mock-where'),
  orderBy:         vi.fn(() => 'mock-orderBy'),
  limit:           vi.fn(() => 'mock-limit'),
  onSnapshot:      vi.fn(() => vi.fn()),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
}))

import {
  submitApplication,
  getApplication,
  updateApplicationStatus,
  withdrawApplication,
  subscribeToRenterApplications,
  subscribeToManagerApplications,
} from '../../firebase/applications'

import { addDoc, getDoc, runTransaction, onSnapshot } from 'firebase/firestore'

beforeEach(() => {
  vi.clearAllMocks()
})

// ─── submitApplication ────────────────────────────────────────────────────────

describe('submitApplication', () => {
  it('calls addDoc and returns the new document id', async () => {
    addDoc.mockResolvedValue({ id: 'app-123' })

    const id = await submitApplication('prop-1', 'mgr-1', 'renter-1', {
      fullName: 'Jane Doe',
      coverNote: 'Great place!',
    })

    expect(addDoc).toHaveBeenCalledOnce()
    expect(addDoc).toHaveBeenCalledWith('mock-collection', expect.objectContaining({
      propertyId: 'prop-1',
      managerId:  'mgr-1',
      renterId:   'renter-1',
      status:     'pending',
      fullName:   'Jane Doe',
    }))
    expect(id).toBe('app-123')
  })

  it('always starts with status "pending"', async () => {
    addDoc.mockResolvedValue({ id: 'app-x' })
    await submitApplication('prop-1', 'mgr-1', 'renter-1', { status: 'approved' })
    expect(addDoc).toHaveBeenCalledWith('mock-collection', expect.objectContaining({ status: 'pending' }))
  })
})

// ─── getApplication ───────────────────────────────────────────────────────────

describe('getApplication', () => {
  it('returns null when the document does not exist', async () => {
    getDoc.mockResolvedValue({ exists: () => false })
    expect(await getApplication('non-existent')).toBeNull()
  })

  it('returns the document data merged with its id', async () => {
    getDoc.mockResolvedValue({
      exists: () => true,
      id: 'app-1',
      data: () => ({ status: 'pending', renterId: 'renter-1' }),
    })
    const result = await getApplication('app-1')
    expect(result).toEqual({ id: 'app-1', status: 'pending', renterId: 'renter-1' })
  })
})

// ─── updateApplicationStatus — transition logic ───────────────────────────────

function mockTransaction(currentStatus, exists = true) {
  runTransaction.mockImplementation(async (_db, callback) => {
    const mockTxn = {
      get:    vi.fn().mockResolvedValue({
        exists: () => exists,
        data:   () => ({ status: currentStatus }),
      }),
      update: vi.fn(),
    }
    return callback(mockTxn)
  })
}

describe('updateApplicationStatus — valid transitions', () => {
  it('allows pending → approved', async () => {
    mockTransaction('pending')
    await expect(updateApplicationStatus('app-1', 'approved', 'mgr-1')).resolves.not.toThrow()
  })

  it('allows pending → declined', async () => {
    mockTransaction('pending')
    await expect(updateApplicationStatus('app-1', 'declined', 'mgr-1')).resolves.not.toThrow()
  })

  it('allows pending → withdrawn', async () => {
    mockTransaction('pending')
    await expect(updateApplicationStatus('app-1', 'withdrawn', 'renter-1')).resolves.not.toThrow()
  })

  it('writes the new status and updatedAt via the transaction', async () => {
    let capturedTxn
    runTransaction.mockImplementation(async (_db, callback) => {
      capturedTxn = {
        get:    vi.fn().mockResolvedValue({ exists: () => true, data: () => ({ status: 'pending' }) }),
        update: vi.fn(),
      }
      return callback(capturedTxn)
    })

    await updateApplicationStatus('app-1', 'approved', 'mgr-1')

    expect(capturedTxn.update).toHaveBeenCalledWith('mock-doc-ref', expect.objectContaining({
      status:   'approved',
      updatedAt: 'SERVER_TS',
    }))
  })
})

describe('updateApplicationStatus — invalid transitions', () => {
  it('throws for approved → pending', async () => {
    mockTransaction('approved')
    await expect(updateApplicationStatus('app-1', 'pending', 'mgr-1'))
      .rejects.toThrow('Invalid transition: approved → pending')
  })

  it('throws for approved → declined', async () => {
    mockTransaction('approved')
    await expect(updateApplicationStatus('app-1', 'declined', 'mgr-1'))
      .rejects.toThrow('Invalid transition')
  })

  it('throws for declined → approved', async () => {
    mockTransaction('declined')
    await expect(updateApplicationStatus('app-1', 'approved', 'mgr-1'))
      .rejects.toThrow('Invalid transition')
  })

  it('throws for withdrawn → pending', async () => {
    mockTransaction('withdrawn')
    await expect(updateApplicationStatus('app-1', 'pending', 'renter-1'))
      .rejects.toThrow('Invalid transition')
  })

  it('throws when the application document does not exist', async () => {
    mockTransaction(null, false)
    await expect(updateApplicationStatus('bad-id', 'approved', 'mgr-1'))
      .rejects.toThrow('Application not found')
  })
})

// ─── withdrawApplication ─────────────────────────────────────────────────────

describe('withdrawApplication', () => {
  it('delegates to updateApplicationStatus with status "withdrawn"', async () => {
    mockTransaction('pending')
    await expect(withdrawApplication('app-1', 'renter-1')).resolves.not.toThrow()
  })

  it('throws when the application is already approved', async () => {
    mockTransaction('approved')
    await expect(withdrawApplication('app-1', 'renter-1')).rejects.toThrow('Invalid transition')
  })
})

// ─── subscribeToRenterApplications ───────────────────────────────────────────

describe('subscribeToRenterApplications', () => {
  it('calls onSnapshot and returns an unsubscribe function', () => {
    const unsub = vi.fn()
    onSnapshot.mockReturnValue(unsub)

    const callback = vi.fn()
    const result = subscribeToRenterApplications('renter-1', callback)

    expect(onSnapshot).toHaveBeenCalledOnce()
    expect(result).toBe(unsub)
  })

  it('maps snapshot docs through the callback', () => {
    onSnapshot.mockImplementation((_q, cb) => {
      cb({
        docs: [
          { id: 'app-1', data: () => ({ status: 'pending', renterId: 'renter-1' }) },
          { id: 'app-2', data: () => ({ status: 'approved', renterId: 'renter-1' }) },
        ],
      })
      return vi.fn()
    })

    const callback = vi.fn()
    subscribeToRenterApplications('renter-1', callback)

    expect(callback).toHaveBeenCalledWith([
      { id: 'app-1', status: 'pending',  renterId: 'renter-1' },
      { id: 'app-2', status: 'approved', renterId: 'renter-1' },
    ])
  })
})

// ─── subscribeToManagerApplications ──────────────────────────────────────────

describe('subscribeToManagerApplications', () => {
  it('returns an unsubscribe function', () => {
    const unsub = vi.fn()
    onSnapshot.mockReturnValue(unsub)
    expect(subscribeToManagerApplications('mgr-1', 'all', vi.fn())).toBe(unsub)
  })
})
