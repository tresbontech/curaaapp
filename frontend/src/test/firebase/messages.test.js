// @vitest-environment node

vi.mock('../../firebase/config', () => ({ db: {} }))

vi.mock('firebase/firestore', () => ({
  collection:      vi.fn(() => 'mock-collection'),
  doc:             vi.fn(() => 'mock-doc-ref'),
  addDoc:          vi.fn(),
  updateDoc:       vi.fn(),
  query:           vi.fn(() => 'mock-query'),
  where:           vi.fn(() => 'mock-where'),
  orderBy:         vi.fn(() => 'mock-orderBy'),
  limit:           vi.fn(() => 'mock-limit'),
  onSnapshot:      vi.fn(() => vi.fn()),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
}))

import { sendMessage, subscribeToMessages, markMessageRead } from '../../firebase/messages'
import { addDoc, updateDoc, onSnapshot } from 'firebase/firestore'

beforeEach(() => {
  vi.clearAllMocks()
})

// ─── sendMessage ──────────────────────────────────────────────────────────────

describe('sendMessage', () => {
  it('calls addDoc with all required message fields', async () => {
    addDoc.mockResolvedValue({})
    await sendMessage('app-1', 'user-1', 'renter', 'Hello there!')
    expect(addDoc).toHaveBeenCalledWith('mock-collection', {
      applicationId: 'app-1',
      senderId:      'user-1',
      senderRole:    'renter',
      body:          'Hello there!',
      read:          false,
      sentAt:        'SERVER_TS',
    })
  })

  it('works for a manager sender role', async () => {
    addDoc.mockResolvedValue({})
    await sendMessage('app-1', 'mgr-1', 'manager', 'Your application looks great.')
    expect(addDoc).toHaveBeenCalledWith('mock-collection', expect.objectContaining({
      senderRole: 'manager',
      senderId:   'mgr-1',
    }))
  })

  it('always sets read to false on creation', async () => {
    addDoc.mockResolvedValue({})
    await sendMessage('app-1', 'user-1', 'renter', 'Hi')
    expect(addDoc).toHaveBeenCalledWith('mock-collection', expect.objectContaining({ read: false }))
  })
})

// ─── markMessageRead ─────────────────────────────────────────────────────────

describe('markMessageRead', () => {
  it('calls updateDoc with { read: true }', async () => {
    updateDoc.mockResolvedValue(undefined)
    await markMessageRead('msg-1')
    expect(updateDoc).toHaveBeenCalledWith('mock-doc-ref', { read: true })
  })
})

// ─── subscribeToMessages ──────────────────────────────────────────────────────

describe('subscribeToMessages', () => {
  it('returns an unsubscribe function', () => {
    const unsub = vi.fn()
    onSnapshot.mockReturnValue(unsub)
    expect(subscribeToMessages('app-1', vi.fn())).toBe(unsub)
  })

  it('maps snapshot docs and passes them to the callback', () => {
    onSnapshot.mockImplementation((_q, cb) => {
      cb({
        docs: [
          { id: 'msg-1', data: () => ({ body: 'Hello', read: false, senderRole: 'renter' }) },
          { id: 'msg-2', data: () => ({ body: 'Hi back', read: true, senderRole: 'manager' }) },
        ],
      })
      return vi.fn()
    })

    const callback = vi.fn()
    subscribeToMessages('app-1', callback)

    expect(callback).toHaveBeenCalledWith([
      { id: 'msg-1', body: 'Hello',   read: false, senderRole: 'renter' },
      { id: 'msg-2', body: 'Hi back', read: true,  senderRole: 'manager' },
    ])
  })
})
