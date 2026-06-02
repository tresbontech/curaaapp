import {
  collection,
  doc,
  addDoc,
  getDoc,
  updateDoc,
  runTransaction,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './config'

const APPLICATIONS_COL = 'applications'
const PAGE_SIZE = 20

// VALID status transitions — enforced here and in Cloud Functions
const VALID_TRANSITIONS = {
  pending: ['approved', 'declined', 'withdrawn'],
  approved: [],
  declined: [],
  withdrawn: [],
}

export async function submitApplication(propertyId, managerId, renterId, data) {
  const ref = await addDoc(collection(db, APPLICATIONS_COL), {
    ...data,
    propertyId,
    managerId,  // denormalised so manager inbox queries work without cross-collection joins
    renterId,
    status: 'pending',
    applicationFeePaid: false,
    backgroundCheckStatus: '',
    creditScore: null,
    submittedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function getApplication(applicationId) {
  const snap = await getDoc(doc(db, APPLICATIONS_COL, applicationId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function updateApplicationStatus(applicationId, newStatus, actorId) {
  // Transaction prevents two concurrent requests both seeing status='pending'
  // and both transitioning — e.g. two simultaneous approve clicks
  await runTransaction(db, async (txn) => {
    const ref = doc(db, APPLICATIONS_COL, applicationId)
    const snap = await txn.get(ref)
    if (!snap.exists()) throw new Error('Application not found')

    const current = snap.data().status
    const allowed = VALID_TRANSITIONS[current] || []
    if (!allowed.includes(newStatus)) {
      throw new Error(`Invalid transition: ${current} → ${newStatus}`)
    }

    txn.update(ref, {
      status: newStatus,
      processedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  })
}

export function subscribeToRenterApplications(renterId, callback) {
  const q = query(
    collection(db, APPLICATIONS_COL),
    where('renterId', '==', renterId),
    orderBy('submittedAt', 'desc'),
    limit(PAGE_SIZE)
  )
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  })
}

export function subscribeToManagerApplications(managerId, statusFilter, callback) {
  const constraints = [
    where('managerId', '==', managerId),
    orderBy('submittedAt', 'desc'),
    limit(PAGE_SIZE),
  ]
  if (statusFilter && statusFilter !== 'all') {
    constraints.push(where('status', '==', statusFilter))
  }
  const q = query(collection(db, APPLICATIONS_COL), ...constraints)
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  })
}

export async function withdrawApplication(applicationId, renterId) {
  await updateApplicationStatus(applicationId, 'withdrawn', renterId)
}
