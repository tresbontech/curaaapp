const { onDocumentCreated } = require('firebase-functions/v2/firestore')
const { getFirestore } = require('firebase-admin/firestore')

exports.onNewMessage = onDocumentCreated('messages/{msgId}', async (event) => {
  const msg = event.data.data()
  const db = getFirestore()

  // Find the application to determine the other party
  const appDoc = await db.doc(`applications/${msg.applicationId}`).get()
  const app = appDoc.data()
  if (!app) return

  // Derive roles from the application document, not from the client-written message field
  const senderIsRenter = msg.senderId === app.renterId
  const senderIsManager = msg.senderId === app.managerId
  if (!senderIsRenter && !senderIsManager) return  // sender is not a party — drop silently

  const recipientId = senderIsRenter ? app.managerId : app.renterId

  const recipientDoc = await db.doc(`users/${recipientId}`).get()
  const recipient = recipientDoc.data()
  if (!recipient?.email) return

  const senderDoc = await db.doc(`users/${msg.senderId}`).get()
  const sender = senderDoc.data()

  const propertyDoc = await db.doc(`properties/${app.propertyId}`).get()
  const property = propertyDoc.data()

  await db.collection('mail').add({
    to: recipient.email,
    template: {
      name: 'new-message',
      data: {
        recipientName: recipient.fullName || 'there',
        senderName: sender?.fullName || 'Someone',
        messagePreview: msg.body.length > 100 ? `${msg.body.slice(0, 100)}…` : msg.body,
        propertyTitle: property?.title || 'a property',
      },
    },
  })
})
