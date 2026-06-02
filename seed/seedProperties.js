/**
 * Seed script — populates 20 demo listings via Admin SDK.
 * Usage: GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccount.json node seed/seedProperties.js
 *
 * This is for beta testing only. Never runs in production flows.
 * The manager UID must exist in the target project's auth/Firestore.
 */

const admin = require('firebase-admin')

admin.initializeApp()
const db = admin.firestore()

// Replace with a real manager UID from your dev project
const DEMO_MANAGER_UID = process.env.DEMO_MANAGER_UID || 'REPLACE_WITH_MANAGER_UID'

const cities = ['Austin', 'Denver', 'Nashville', 'Phoenix', 'Portland']

const properties = [
  { title: 'Bright 1BR apartment near downtown', city: 'Austin', state: 'TX', zipCode: '78701', addressLine1: '201 W 5th St', bedrooms: 1, bathrooms: 1, monthlyRent: 1500, securityDeposit: 1500, squareFeet: 650, propertyType: 'apartment', petFriendly: false, parkingAvailable: true, laundryAvailable: true },
  { title: 'Spacious 2BR condo with city views', city: 'Austin', state: 'TX', zipCode: '78703', addressLine1: '800 W 6th St', bedrooms: 2, bathrooms: 2, monthlyRent: 2400, securityDeposit: 2400, squareFeet: 1100, propertyType: 'condo', petFriendly: true, parkingAvailable: true, laundryAvailable: true },
  { title: 'Cozy studio in South Congress', city: 'Austin', state: 'TX', zipCode: '78704', addressLine1: '1501 S Congress Ave', bedrooms: 0, bathrooms: 1, monthlyRent: 1200, securityDeposit: 1200, squareFeet: 450, propertyType: 'apartment', petFriendly: false, parkingAvailable: false, laundryAvailable: false },
  { title: 'Modern 3BR house with yard', city: 'Austin', state: 'TX', zipCode: '78745', addressLine1: '5200 Manchaca Rd', bedrooms: 3, bathrooms: 2, monthlyRent: 2800, securityDeposit: 2800, squareFeet: 1500, propertyType: 'house', petFriendly: true, parkingAvailable: true, laundryAvailable: true },
  { title: 'Stylish 2BR townhouse in Capitol Hill', city: 'Denver', state: 'CO', zipCode: '80203', addressLine1: '1234 E Colfax Ave', bedrooms: 2, bathrooms: 1.5, monthlyRent: 2100, securityDeposit: 2100, squareFeet: 950, propertyType: 'townhouse', petFriendly: true, parkingAvailable: true, laundryAvailable: true },
  { title: 'Urban loft 1BR in RiNo district', city: 'Denver', state: 'CO', zipCode: '80216', addressLine1: '3700 Blake St', bedrooms: 1, bathrooms: 1, monthlyRent: 1800, securityDeposit: 1800, squareFeet: 720, propertyType: 'apartment', petFriendly: false, parkingAvailable: false, laundryAvailable: true },
  { title: 'Mountain-view 3BR home', city: 'Denver', state: 'CO', zipCode: '80219', addressLine1: '4500 W 44th Ave', bedrooms: 3, bathrooms: 2, monthlyRent: 3200, securityDeposit: 3200, squareFeet: 1800, propertyType: 'house', petFriendly: true, parkingAvailable: true, laundryAvailable: true },
  { title: 'Charming 1BR near Vanderbilt', city: 'Nashville', state: 'TN', zipCode: '37212', addressLine1: '2100 West End Ave', bedrooms: 1, bathrooms: 1, monthlyRent: 1350, securityDeposit: 1350, squareFeet: 600, propertyType: 'apartment', petFriendly: false, parkingAvailable: true, laundryAvailable: false },
  { title: 'Music Row 2BR with parking', city: 'Nashville', state: 'TN', zipCode: '37203', addressLine1: '17 Music Square W', bedrooms: 2, bathrooms: 2, monthlyRent: 1950, securityDeposit: 1950, squareFeet: 950, propertyType: 'apartment', petFriendly: false, parkingAvailable: true, laundryAvailable: true },
  { title: 'East Nashville bungalow 3BR', city: 'Nashville', state: 'TN', zipCode: '37206', addressLine1: '800 Fatherland St', bedrooms: 3, bathrooms: 1, monthlyRent: 2200, securityDeposit: 2200, squareFeet: 1200, propertyType: 'house', petFriendly: true, parkingAvailable: true, laundryAvailable: true },
  { title: 'Scottsdale 2BR condo with pool', city: 'Phoenix', state: 'AZ', zipCode: '85251', addressLine1: '7700 E Indian School Rd', bedrooms: 2, bathrooms: 2, monthlyRent: 1700, securityDeposit: 1700, squareFeet: 900, propertyType: 'condo', petFriendly: false, parkingAvailable: true, laundryAvailable: true },
  { title: 'Desert Ridge 4BR family home', city: 'Phoenix', state: 'AZ', zipCode: '85054', addressLine1: '3900 E Deer Valley Dr', bedrooms: 4, bathrooms: 3, monthlyRent: 3500, securityDeposit: 3500, squareFeet: 2200, propertyType: 'house', petFriendly: true, parkingAvailable: true, laundryAvailable: true },
  { title: 'Tempe 1BR near ASU campus', city: 'Phoenix', state: 'AZ', zipCode: '85281', addressLine1: '920 S Mill Ave', bedrooms: 1, bathrooms: 1, monthlyRent: 1100, securityDeposit: 1100, squareFeet: 500, propertyType: 'apartment', petFriendly: false, parkingAvailable: false, laundryAvailable: false },
  { title: 'Pearl District 1BR apartment', city: 'Portland', state: 'OR', zipCode: '97209', addressLine1: '935 NW Davis St', bedrooms: 1, bathrooms: 1, monthlyRent: 1650, securityDeposit: 1650, squareFeet: 700, propertyType: 'apartment', petFriendly: true, parkingAvailable: false, laundryAvailable: true },
  { title: 'Hawthorne 2BR craftsman house', city: 'Portland', state: 'OR', zipCode: '97214', addressLine1: '3300 SE Hawthorne Blvd', bedrooms: 2, bathrooms: 1, monthlyRent: 2000, securityDeposit: 2000, squareFeet: 1050, propertyType: 'house', petFriendly: true, parkingAvailable: true, laundryAvailable: true },
  { title: 'NW Portland 3BR home with garage', city: 'Portland', state: 'OR', zipCode: '97210', addressLine1: '2344 NW Westover Rd', bedrooms: 3, bathrooms: 2, monthlyRent: 2900, securityDeposit: 2900, squareFeet: 1600, propertyType: 'house', petFriendly: true, parkingAvailable: true, laundryAvailable: true },
  { title: 'Sellwood 1BR near river', city: 'Portland', state: 'OR', zipCode: '97202', addressLine1: '1234 SE Tacoma St', bedrooms: 1, bathrooms: 1, monthlyRent: 1450, securityDeposit: 1450, squareFeet: 620, propertyType: 'apartment', petFriendly: false, parkingAvailable: true, laundryAvailable: false },
  { title: 'LoDo Denver studio loft', city: 'Denver', state: 'CO', zipCode: '80202', addressLine1: '1600 Larimer St', bedrooms: 0, bathrooms: 1, monthlyRent: 1400, securityDeposit: 1400, squareFeet: 480, propertyType: 'apartment', petFriendly: false, parkingAvailable: false, laundryAvailable: true },
  { title: 'South Lamar 2BR apartment', city: 'Austin', state: 'TX', zipCode: '78704', addressLine1: '2900 S Lamar Blvd', bedrooms: 2, bathrooms: 1, monthlyRent: 1950, securityDeposit: 1950, squareFeet: 880, propertyType: 'apartment', petFriendly: true, parkingAvailable: true, laundryAvailable: true },
  { title: 'Green Hills 2BR condo', city: 'Nashville', state: 'TN', zipCode: '37215', addressLine1: '4000 Hillsboro Pike', bedrooms: 2, bathrooms: 2, monthlyRent: 2300, securityDeposit: 2300, squareFeet: 1000, propertyType: 'condo', petFriendly: false, parkingAvailable: true, laundryAvailable: true },
]

async function seed() {
  console.log(`Seeding ${properties.length} demo properties for manager ${DEMO_MANAGER_UID}…`)

  for (const prop of properties) {
    await db.collection('properties').add({
      ...prop,
      managerId: DEMO_MANAGER_UID,
      description: `Welcome to this wonderful ${prop.propertyType} in ${prop.city}. This ${prop.bedrooms > 0 ? `${prop.bedrooms}-bedroom` : 'studio'} home offers a comfortable living space with great amenities.`,
      country: 'USA',
      photoUrls: [],
      amenities: [],
      geoPoint: null,
      availableDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'available',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    })
    process.stdout.write('.')
  }

  console.log('\nDone! 20 properties seeded.')
  process.exit(0)
}

seed().catch(err => { console.error(err); process.exit(1) })
