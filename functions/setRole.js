const { onCall } = require('firebase-functions/v2/https')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore, FieldValue } = require('firebase-admin/firestore')

// Called by the registration flow to set the custom claim role on a user's token.
// The role is read from Firestore (set at registration) and stamped into the custom claim
// so it's available on request.auth.token.role in security rules.
exports.setUserRole = onCall({ maxInstances: 5 }, async (request) => {
  const uid = request.auth?.uid
  if (!uid) throw new Error('Unauthenticated')

  const db = getFirestore()
  const userDoc = await db.doc(`users/${uid}`).get()
  if (!userDoc.exists) throw new Error('User profile not found')

  const { role } = userDoc.data()
  if (!['renter', 'manager'].includes(role)) throw new Error('Invalid role')

  await getAuth().setCustomUserClaims(uid, { role })
  await db.doc(`users/${uid}`).update({ updatedAt: FieldValue.serverTimestamp() })

  return { success: true, role }
})
