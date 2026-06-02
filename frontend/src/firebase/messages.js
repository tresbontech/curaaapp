import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  updateDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './config'

const MESSAGES_COL = 'messages'

export async function sendMessage(applicationId, senderId, senderRole, body) {
  await addDoc(collection(db, MESSAGES_COL), {
    applicationId,
    senderId,
    senderRole,
    body,
    read: false,
    sentAt: serverTimestamp(),
  })
}

export function subscribeToMessages(applicationId, callback) {
  const q = query(
    collection(db, MESSAGES_COL),
    where('applicationId', '==', applicationId),
    orderBy('sentAt', 'asc'),
    limit(200)
  )
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  })
}

export async function markMessageRead(messageId) {
  await updateDoc(doc(db, MESSAGES_COL, messageId), { read: true })
}
