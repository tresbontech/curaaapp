import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './config'

const SAVED_COL = 'savedProperties'

export async function saveProperty(userId, propertyId) {
  await addDoc(collection(db, SAVED_COL), {
    userId,
    propertyId,
    savedAt: serverTimestamp(),
  })
}

export async function unsaveProperty(userId, propertyId) {
  const q = query(
    collection(db, SAVED_COL),
    where('userId', '==', userId),
    where('propertyId', '==', propertyId),
    limit(1)
  )
  const snap = await getDocs(q)
  if (!snap.empty) {
    await deleteDoc(doc(db, SAVED_COL, snap.docs[0].id))
  }
}

export function subscribeToSavedProperties(userId, callback) {
  const q = query(
    collection(db, SAVED_COL),
    where('userId', '==', userId),
    orderBy('savedAt', 'desc'),
    limit(50)
  )
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  })
}
