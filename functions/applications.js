const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore')
const { getFirestore, FieldValue } = require('firebase-admin/firestore')

// Status transitions that are allowed — enforce server-side in addition to client
const VALID_TRANSITIONS = {
  pending: ['approved', 'declined', 'withdrawn'],
  approved: [],
  declined: [],
  withdrawn: [],
}

exports.onNewApplication = onDocumentCreated('applications/{appId}', async (event) => {
  const app = event.data.data()
  const db = getFirestore()

  // Fetch manager's email
  const managerDoc = await db.doc(`users/${app.managerId}`).get()
  const manager = managerDoc.data()
  if (!manager?.email) return

  // Fetch property title
  const propertyDoc = await db.doc(`properties/${app.propertyId}`).get()
  const property = propertyDoc.data()

  await db.collection('mail').add({
    to: manager.email,
    template: {
      name: 'new-application',
      data: {
        managerName: manager.fullName || 'Property Manager',
        applicantName: app.fullName,
        propertyTitle: property?.title || 'your property',
        submittedAt: new Date().toLocaleDateString(),
      },
    },
  })
})

exports.onStatusChange = onDocumentUpdated('applications/{appId}', async (event) => {
  const before = event.data.before.data()
  const after = event.data.after.data()

  if (before.status === after.status) return

  // Enforce valid transition
  const allowed = VALID_TRANSITIONS[before.status] || []
  if (!allowed.includes(after.status)) {
    // Revert to previous status — security rule should also block this
    await event.data.after.ref.update({ status: before.status })
    return
  }

  const db = getFirestore()

  // Email the renter
  const renterDoc = await db.doc(`users/${after.renterId}`).get()
  const renter = renterDoc.data()
  if (!renter?.email) return

  const propertyDoc = await db.doc(`properties/${after.propertyId}`).get()
  const property = propertyDoc.data()

  const templateName = after.status === 'approved'
    ? 'application-approved'
    : after.status === 'declined'
    ? 'application-declined'
    : 'application-withdrawn'

  await db.collection('mail').add({
    to: renter.email,
    template: {
      name: templateName,
      data: {
        renterName: renter.fullName || 'Applicant',
        propertyTitle: property?.title || 'the property',
        status: after.status,
      },
    },
  })

  // When a property is approved, mark it rented and auto-decline other pending applications
  if (after.status === 'approved') {
    await db.doc(`properties/${after.propertyId}`).update({
      status: 'rented',
      updatedAt: FieldValue.serverTimestamp(),
    })

    const pendingApps = await db.collection('applications')
      .where('propertyId', '==', after.propertyId)
      .where('status', '==', 'pending')
      .get()

    // Firestore batches cap at 500 ops — chunk to stay within the limit
    const BATCH_LIMIT = 499
    const docs = pendingApps.docs
    for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
      const batch = db.batch()
      docs.slice(i, i + BATCH_LIMIT).forEach(doc => {
        batch.update(doc.ref, { status: 'declined', updatedAt: FieldValue.serverTimestamp() })
      })
      await batch.commit()
    }
  }
})
