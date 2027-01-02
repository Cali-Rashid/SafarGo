import 'dotenv/config'
import { hashPassword } from '../src/auth.js'
import { prisma } from '../src/db.js'

if (process.env.SEED_DEMO_DATA !== 'true') {
  await prisma.$disconnect()
  process.exit(0)
}

const demoPassword = process.env.DEMO_PASSWORD ?? 'safargo-dev-only'
const passwordHash = await hashPassword(demoPassword)

async function account(email: string, name: string, role: 'CUSTOMER' | 'BRAND' | 'DEALERSHIP' | 'AGENCY' | 'ADMIN') {
  return prisma.user.upsert({
    where: { email },
    update: { name, role, passwordHash, banned: false },
    create: { email, name, role, passwordHash },
  })
}

try {
  const customer = await account('customer@example.com', 'Sample Customer', 'CUSTOMER')
  const brandOwner = await account('brand@example.com', 'Toyota brand team', 'BRAND')
  const dealerOwner = await account('dealer@example.com', 'Harbour Motors', 'DEALERSHIP')
  await account('agency@example.com', 'Coastline Rentals', 'AGENCY')
  await account('admin@example.com', 'Sample Admin', 'ADMIN')

  const brand = await prisma.business.upsert({
    where: { ownerId: brandOwner.id },
    update: { id: 'toyota', kind: 'BRAND', approval: 'APPROVED', name: 'Toyota', about: 'Toyota vehicle catalogue.' },
    create: { id: 'toyota', ownerId: brandOwner.id, kind: 'BRAND', approval: 'APPROVED', name: 'Toyota', about: 'Toyota vehicle catalogue.' },
  })
  const dealer = await prisma.business.upsert({
    where: { ownerId: dealerOwner.id },
    update: { id: 'harbour-motors', kind: 'DEALERSHIP', approval: 'APPROVED', name: 'Harbour Motors', address: '14 Quay Road, Harbour', area: 'Harbour', phone: '+1 202 555 0110', whatsapp: '+1 202 555 0110' },
    create: { id: 'harbour-motors', ownerId: dealerOwner.id, kind: 'DEALERSHIP', approval: 'APPROVED', name: 'Harbour Motors', address: '14 Quay Road, Harbour', area: 'Harbour', phone: '+1 202 555 0110', whatsapp: '+1 202 555 0110' },
  })

  await prisma.vehicle.upsert({
    where: { id: 'tucson' },
    update: { brandId: brand.id, model: 'Tucson', year: 2023, body: 'suv', transmission: 'Automatic', fuel: 'Petrol', engine: '2.5 L 4-cylinder', horsepower: 187 },
    create: { id: 'tucson', brandId: brand.id, model: 'Tucson', year: 2023, body: 'suv', transmission: 'Automatic', fuel: 'Petrol', engine: '2.5 L 4-cylinder', horsepower: 187 },
  })
  await prisma.vehicle.upsert({
    where: { id: 'corolla' },
    update: { brandId: brand.id, model: 'Corolla', year: 2023, body: 'sedan', transmission: 'Automatic', fuel: 'Petrol', engine: '2.0 L 4-cylinder', horsepower: 169 },
    create: { id: 'corolla', brandId: brand.id, model: 'Corolla', year: 2023, body: 'sedan', transmission: 'Automatic', fuel: 'Petrol', engine: '2.0 L 4-cylinder', horsepower: 169 },
  })

  await prisma.offer.upsert({
    where: { id: 'offer-tucson' },
    update: { vehicleId: 'tucson', sellerId: dealer.id, mode: 'BUY', condition: 'used', price: '25900.00', mileageKm: 18_000, quantity: 1, available: true },
    create: { id: 'offer-tucson', vehicleId: 'tucson', sellerId: dealer.id, mode: 'BUY', condition: 'used', price: '25900.00', mileageKm: 18_000, quantity: 1, available: true },
  })
  await prisma.offer.upsert({
    where: { id: 'offer-corolla' },
    update: { vehicleId: 'corolla', sellerId: dealer.id, mode: 'BUY', condition: 'new', price: '24500.00', quantity: 6, available: true },
    create: { id: 'offer-corolla', vehicleId: 'corolla', sellerId: dealer.id, mode: 'BUY', condition: 'new', price: '24500.00', quantity: 6, available: true },
  })

  await prisma.enquiry.upsert({
    where: { id: 'e2' }, update: {},
    create: { id: 'e2', customerId: customer.id, offerId: 'offer-tucson' },
  })
  await prisma.enquiry.upsert({
    where: { id: 'e3' }, update: {},
    create: { id: 'e3', customerId: customer.id, offerId: 'offer-corolla' },
  })
  const existingClaim = await prisma.saleClaim.findUnique({ where: { enquiryId: 'e2' } })
  if (!existingClaim) {
    await prisma.saleClaim.create({
      data: {
        id: 'sale-claim-e2', enquiryId: 'e2', customerId: customer.id, sellerId: dealer.id,
        offerId: 'offer-tucson', vehicleId: 'tucson', saleDate: new Date(), status: 'AWAITING_CUSTOMER',
      },
    })
  }

  console.info(`Seeded SafarGo demo accounts. Password: ${demoPassword}`)
} finally {
  await prisma.$disconnect()
}
