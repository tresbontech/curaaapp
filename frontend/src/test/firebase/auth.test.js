// @vitest-environment node

vi.mock('../../firebase/config', () => ({ auth: {}, db: {} }))

vi.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword:     vi.fn(),
  signInWithPopup:                vi.fn(),
  GoogleAuthProvider:             vi.fn(),
  signOut:                        vi.fn(),
  onAuthStateChanged:             vi.fn(() => vi.fn()),
  updateProfile:                  vi.fn(),
}))

vi.mock('firebase/firestore', () => ({
  doc:             vi.fn(() => 'mock-doc-ref'),
  setDoc:          vi.fn(),
  getDoc:          vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
}))

import {
  signUp,
  signIn,
  signOut,
  getUserProfile,
  updateUserProfile,
  getRoleFromClaims,
} from '../../firebase/auth'

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth'

import { setDoc, getDoc } from 'firebase/firestore'

beforeEach(() => {
  vi.clearAllMocks()
})

// ─── signUp ───────────────────────────────────────────────────────────────────

describe('signUp', () => {
  it('calls createUserWithEmailAndPassword with email and password', async () => {
    const mockUser = { uid: 'uid-1' }
    createUserWithEmailAndPassword.mockResolvedValue({ user: mockUser })
    updateProfile.mockResolvedValue(undefined)
    setDoc.mockResolvedValue(undefined)

    await signUp('test@example.com', 'secret123', 'John Doe', 'renter')

    expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'test@example.com',
      'secret123'
    )
  })

  it('sets the user displayName via updateProfile', async () => {
    const mockUser = { uid: 'uid-1' }
    createUserWithEmailAndPassword.mockResolvedValue({ user: mockUser })
    updateProfile.mockResolvedValue(undefined)
    setDoc.mockResolvedValue(undefined)

    await signUp('test@example.com', 'secret123', 'John Doe', 'renter')

    expect(updateProfile).toHaveBeenCalledWith(mockUser, { displayName: 'John Doe' })
  })

  it('writes the user document to Firestore with correct fields', async () => {
    const mockUser = { uid: 'uid-1' }
    createUserWithEmailAndPassword.mockResolvedValue({ user: mockUser })
    updateProfile.mockResolvedValue(undefined)
    setDoc.mockResolvedValue(undefined)

    await signUp('test@example.com', 'secret123', 'John Doe', 'renter')

    expect(setDoc).toHaveBeenCalledWith('mock-doc-ref', expect.objectContaining({
      uid:      'uid-1',
      email:    'test@example.com',
      fullName: 'John Doe',
      role:     'renter',
    }))
  })

  it('returns the Firebase user object', async () => {
    const mockUser = { uid: 'uid-1' }
    createUserWithEmailAndPassword.mockResolvedValue({ user: mockUser })
    updateProfile.mockResolvedValue(undefined)
    setDoc.mockResolvedValue(undefined)

    const result = await signUp('test@example.com', 'secret123', 'Jane', 'manager')
    expect(result).toBe(mockUser)
  })
})

// ─── signIn ───────────────────────────────────────────────────────────────────

describe('signIn', () => {
  it('returns the authenticated user', async () => {
    const mockUser = { uid: 'uid-2' }
    signInWithEmailAndPassword.mockResolvedValue({ user: mockUser })

    const result = await signIn('test@example.com', 'password')
    expect(result).toBe(mockUser)
  })

  it('propagates errors from Firebase', async () => {
    signInWithEmailAndPassword.mockRejectedValue(new Error('auth/wrong-password'))
    await expect(signIn('test@example.com', 'wrong')).rejects.toThrow('auth/wrong-password')
  })
})

// ─── signOut ──────────────────────────────────────────────────────────────────

describe('signOut', () => {
  it('calls the Firebase signOut function', async () => {
    firebaseSignOut.mockResolvedValue(undefined)
    await signOut()
    expect(firebaseSignOut).toHaveBeenCalledOnce()
  })
})

// ─── getUserProfile ───────────────────────────────────────────────────────────

describe('getUserProfile', () => {
  it('returns null when the user document does not exist', async () => {
    getDoc.mockResolvedValue({ exists: () => false })
    expect(await getUserProfile('uid-unknown')).toBeNull()
  })

  it('returns the profile data merged with the document id', async () => {
    getDoc.mockResolvedValue({
      exists: () => true,
      id: 'uid-1',
      data: () => ({ fullName: 'John Doe', role: 'renter' }),
    })
    const result = await getUserProfile('uid-1')
    expect(result).toEqual({ id: 'uid-1', fullName: 'John Doe', role: 'renter' })
  })
})

// ─── updateUserProfile ────────────────────────────────────────────────────────

describe('updateUserProfile', () => {
  it('calls setDoc with merge:true and updatedAt', async () => {
    setDoc.mockResolvedValue(undefined)
    await updateUserProfile('uid-1', { phone: '5125551234' })
    expect(setDoc).toHaveBeenCalledWith(
      'mock-doc-ref',
      expect.objectContaining({ phone: '5125551234', updatedAt: 'SERVER_TS' }),
      { merge: true }
    )
  })
})

// ─── getRoleFromClaims ────────────────────────────────────────────────────────

describe('getRoleFromClaims', () => {
  it('returns null for a null user', () => {
    expect(getRoleFromClaims(null)).toBeNull()
  })

  it('returns null when reloadUserInfo is absent', () => {
    expect(getRoleFromClaims({})).toBeNull()
  })

  it('returns null when customAttributes is absent', () => {
    expect(getRoleFromClaims({ reloadUserInfo: {} })).toBeNull()
  })

  it('extracts the role from customAttributes JSON', () => {
    const user = {
      reloadUserInfo: { customAttributes: JSON.stringify({ role: 'manager' }) },
    }
    expect(getRoleFromClaims(user)).toBe('manager')
  })

  it('extracts renter role correctly', () => {
    const user = {
      reloadUserInfo: { customAttributes: JSON.stringify({ role: 'renter' }) },
    }
    expect(getRoleFromClaims(user)).toBe('renter')
  })
})
