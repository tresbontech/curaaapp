import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  arrayUnion,
  arrayRemove,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './config'

const PROPERTIES_COL = 'properties'
const PAGE_SIZE = 20

export async function createProperty(managerId, data) {
  const ref = await addDoc(collection(db, PROPERTIES_COL), {
    ...data,
    managerId,
    status: 'draft',
    photoUrls: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function getProperty(propertyId) {
  const snap = await getDoc(doc(db, PROPERTIES_COL, propertyId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function updateProperty(propertyId, data) {
  await updateDoc(doc(db, PROPERTIES_COL, propertyId), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export async function publishProperty(propertyId) {
  await updateDoc(doc(db, PROPERTIES_COL, propertyId), {
    status: 'available',
    updatedAt: serverTimestamp(),
  })
}

export async function searchProperties({ city, minRent, maxRent, bedrooms } = {}) {
  const constraints = [
    where('status', '==', 'available'),
    limit(PAGE_SIZE),
  ]
  if (city) constraints.push(where('city', '==', city))
  if (bedrooms) constraints.push(where('bedrooms', '==', Number(bedrooms)))
  if (minRent) constraints.push(where('monthlyRent', '>=', Number(minRent)))
  if (maxRent) constraints.push(where('monthlyRent', '<=', Number(maxRent)))

  const q = query(collection(db, PROPERTIES_COL), ...constraints)
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export function subscribeToManagerProperties(managerId, callback) {
  const q = query(
    collection(db, PROPERTIES_COL),
    where('managerId', '==', managerId),
    orderBy('createdAt', 'desc'),
    limit(50)
  )
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  })
}

export function subscribeToProperty(propertyId, callback) {
  return onSnapshot(doc(db, PROPERTIES_COL, propertyId), snap => {
    callback(snap.exists() ? { id: snap.id, ...snap.data() } : null)
  })
}

export async function addPhotoUrl(propertyId, url) {
  // arrayUnion is atomic — safe under concurrent uploads
  await updateDoc(doc(db, PROPERTIES_COL, propertyId), {
    photoUrls: arrayUnion(url),
    updatedAt: serverTimestamp(),
  })
}

export async function removePhotoUrl(propertyId, url) {
  // arrayRemove is atomic — no read-then-write race
  await updateDoc(doc(db, PROPERTIES_COL, propertyId), {
    photoUrls: arrayRemove(url),
    updatedAt: serverTimestamp(),
  })
}
