const { onCall } = require('firebase-functions/v2/https')
const { getFirestore } = require('firebase-admin/firestore')

exports.searchProperties = onCall({ maxInstances: 10 }, async (request) => {
  const { city, minRent, maxRent, bedrooms } = request.data || {}
  const db = getFirestore()

  let q = db.collection('properties').where('status', '==', 'available')

  if (city) q = q.where('city', '==', city)
  if (bedrooms) q = q.where('bedrooms', '==', Number(bedrooms))
  if (minRent) q = q.where('monthlyRent', '>=', Number(minRent))
  if (maxRent) q = q.where('monthlyRent', '<=', Number(maxRent))

  q = q.orderBy('monthlyRent').limit(50)

  const snap = await q.get()
  return {
    status: 'success',
    data: {
      properties: snap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
      pagination: { page: 1, limit: 50, total: snap.size },
    },
  }
})
