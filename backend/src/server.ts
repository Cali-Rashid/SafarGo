import 'dotenv/config'
import Fastify, { type FastifyRequest } from 'fastify'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import { z } from 'zod'
import { BusinessKind } from './generated/prisma/client.js'
import { ApiError, currentUser, endSession, hashPassword, publicUser, requireUser, startSession, verifyPassword } from './auth.js'
import { prisma } from './db.js'

const port = Number(process.env.PORT ?? 3001)
const host = process.env.HOST ?? '0.0.0.0'
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'
const app = Fastify({ logger: true, bodyLimit: 1_000_000 })

await app.register(cookie)
await app.register(cors, {
  origin: frontendOrigin,
  credentials: true,
  allowedHeaders: ['Content-Type', 'X-SafarGo-Request'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
})
await app.register(rateLimit, { max: 120, timeWindow: '1 minute' })

app.addHook('preHandler', async (request, reply) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) return
  const origin = request.headers.origin
  if (origin && origin !== frontendOrigin) throw new ApiError(403, 'forbidden', 'This request origin is not allowed.')
  if (request.cookies?.safargo_session && request.headers['x-safargo-request'] !== '1') {
    throw new ApiError(403, 'forbidden', 'This request could not be verified. Refresh the page and try again.')
  }
  void reply
})

app.setErrorHandler((error, request, reply) => {
  if (error instanceof ApiError) return reply.code(error.status).send({ error: { code: error.code, message: error.message } })
  if (error instanceof Error && 'code' in error && error.code === 'P2002') return reply.code(409).send({ error: { code: 'conflict', message: 'A record with these details already exists.' } })
  if (error instanceof Error && 'code' in error && error.code === 'P2025') return reply.code(404).send({ error: { code: 'not_found', message: 'This record could not be found.' } })
  request.log.error(error)
  return reply.code(500).send({ error: { code: 'server_error', message: 'The request could not be completed.' } })
})

const parseBody = <T>(schema: z.ZodType<T>, input: unknown): T => {
  const result = schema.safeParse(input)
  if (!result.success) throw new ApiError(400, 'invalid', result.error.issues.map((issue) => issue.message).join(' '))
  return result.data
}

const registerSchema = z.object({
  role: z.enum(['customer', 'brand', 'dealership', 'agency']),
  name: z.string().trim().min(1).max(120),
  email: z.email().trim().toLowerCase(),
  phone: z.string().trim().max(40).default(''),
  password: z.string().min(8).max(200),
  business: z.object({
    name: z.string().trim().min(1).max(160),
    about: z.string().trim().max(3000).default(''),
    address: z.string().trim().max(240).default(''),
    area: z.string().trim().max(120).default(''),
    phone: z.string().trim().max(40).default(''),
    whatsapp: z.string().trim().max(40).default(''),
    logoUrl: z.url().optional(),
  }).optional(),
})

const loginSchema = z.object({ email: z.email().trim().toLowerCase(), password: z.string().min(1).max(200) })
const profileSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(240),
  avatarUrl: z.url().optional(),
})
const enquirySchema = z.object({ offerId: z.string().min(1), startDate: z.iso.date().optional(), days: z.number().int().min(1).max(365).optional() })
const confirmSchema = z.object({ purchased: z.boolean() })
const saleDateSchema = z.object({ saleDate: z.iso.date() })
const reviewSchema = z.object({ rating: z.number().int().min(1).max(5), text: z.string().trim().min(1).max(1000) })
const resolveSchema = z.object({ verified: z.boolean() })

const roleFor = (role: string) => role.toLowerCase()
const approvalFor = (approval: string) => approval.toLowerCase()
const todayUtc = () => new Date().toISOString().slice(0, 10)
const dateValue = (date: string) => new Date(`${date}T00:00:00.000Z`)
const asUser = (request: FastifyRequest) => requireUser(request)
const saleStatus = (status: string) => status.toLowerCase()

function saleClaimView(claim: {
  id: string; enquiryId: string; customerId: string; sellerId: string; offerId: string; vehicleId: string;
  saleDate: Date; status: string; createdAt: Date; customerRespondedAt: Date | null; adminResolvedAt: Date | null;
  customer: { name: string }; seller: { name: string }; vehicle: { model: string; brand: { name: string } }
}) {
  return {
    id: claim.id,
    enquiryId: claim.enquiryId,
    customerId: claim.customerId,
    customerName: claim.customer.name,
    sellerId: claim.sellerId,
    sellerName: claim.seller.name,
    offerId: claim.offerId,
    vehicleId: claim.vehicleId,
    vehicleName: `${claim.vehicle.brand.name} ${claim.vehicle.model}`,
    saleDate: claim.saleDate.toISOString().slice(0, 10),
    status: saleStatus(claim.status),
    createdAt: claim.createdAt.toISOString(),
    customerRespondedAt: claim.customerRespondedAt?.toISOString(),
    adminResolvedAt: claim.adminResolvedAt?.toISOString(),
  }
}

function enquiryView(enquiry: {
  id: string; customerId: string; startDate: Date | null; days: number | null; createdAt: Date;
  customer: { name: string };
  offer: { id: string; vehicleId: string; sellerId: string; mode: string; condition: string; price: { toNumber(): number }; mileageKm: number; quantity: number; available: boolean; imageUrls: string[]; description: string;
    seller: { id: string; kind: string; name: string; logoUrl: string | null; about: string; area: string; address: string; phone: string; whatsapp: string };
    vehicle: { id: string; model: string; year: number; imageUrls: string[]; brand: { id: string; name: string } };
  }
}) {
  const seller = enquiry.offer.seller
  const vehicle = enquiry.offer.vehicle
  const startDate = enquiry.startDate?.toISOString().slice(0, 10)
  const returnDate = startDate && enquiry.days ? new Date(dateValue(startDate).getTime() + enquiry.days * 86_400_000).toISOString().slice(0, 10) : undefined
  return {
    id: enquiry.id,
    customerId: enquiry.customerId,
    customerName: enquiry.customer.name,
    createdAt: enquiry.createdAt.toISOString(),
    startDate,
    days: enquiry.days ?? undefined,
    returnDate,
    datesPassed: !!startDate && startDate < todayUtc(),
    offer: {
      id: enquiry.offer.id, vehicleId: enquiry.offer.vehicleId, sellerId: enquiry.offer.sellerId,
      mode: enquiry.offer.mode.toLowerCase(), condition: enquiry.offer.condition.toLowerCase(),
      price: enquiry.offer.price.toNumber(), mileageKm: enquiry.offer.mileageKm,
      quantity: enquiry.offer.quantity, available: enquiry.offer.available,
      images: enquiry.offer.imageUrls, description: enquiry.offer.description,
      seller: {
        id: seller.id, kind: seller.kind.toLowerCase(), name: seller.name, logoUrl: seller.logoUrl ?? undefined,
        about: seller.about, area: seller.area, address: seller.address, phone: seller.phone, whatsapp: seller.whatsapp,
        reviewCount: 0,
      },
    },
    vehicle: {
      id: vehicle.id, model: vehicle.model, year: vehicle.year, images: vehicle.imageUrls,
      brand: { id: vehicle.brand.id, name: vehicle.brand.name },
    },
  }
}

const saleClaimInclude = { customer: { select: { name: true } }, seller: { select: { name: true } }, vehicle: { include: { brand: { select: { name: true } } } } } as const

app.get('/health', async () => {
  await prisma.user.count()
  return { status: 'ok', database: 'connected' }
})

app.get('/api/v1/auth/me', async (request) => {
  const user = await currentUser(request)
  return user ? publicUser(user) : null
})

app.post('/api/v1/auth/register', async (request, reply) => {
  const input = parseBody(registerSchema, request.body)
  if (input.role !== 'customer' && !input.business) throw new ApiError(400, 'invalid', 'Business details are required for this account type.')
  const passwordHash = await hashPassword(input.password)
  const role = input.role.toUpperCase() as 'CUSTOMER' | 'BRAND' | 'DEALERSHIP' | 'AGENCY'
  const user = await prisma.user.create({
    data: {
      name: input.name, email: input.email, phone: input.phone, passwordHash, role,
      ...(input.business ? {
        business: { create: {
          kind: role as BusinessKind,
          approval: 'PENDING',
          name: input.business.name,
          about: input.business.about,
          address: input.business.address,
          area: input.business.area,
          phone: input.business.phone || input.phone,
          whatsapp: input.business.whatsapp,
          logoUrl: input.business.logoUrl,
        } },
      } : {}),
    }, include: { business: true },
  })
  await startSession(reply, user.id)
  return reply.code(201).send(publicUser(user))
})

app.post('/api/v1/auth/sign-in', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (request, reply) => {
  const input = parseBody(loginSchema, request.body)
  const user = await prisma.user.findUnique({ where: { email: input.email }, include: { business: true } })
  if (!user || user.banned || !(await verifyPassword(user.passwordHash, input.password))) {
    throw new ApiError(401, 'unauthenticated', 'Email or password is incorrect.')
  }
  await startSession(reply, user.id)
  return publicUser(user)
})

app.delete('/api/v1/auth/session', async (request, reply) => {
  await endSession(request, reply)
  return reply.code(204).send()
})

app.patch('/api/v1/me', async (request) => {
  const user = await requireUser(request)
  const input = parseBody(profileSchema, request.body)
  const updated = await prisma.user.update({ where: { id: user.id }, data: input, include: { business: true } })
  return publicUser(updated)
})

app.get('/api/v1/business', async (request) => {
  const user = await requireUser(request, ['BRAND', 'DEALERSHIP', 'AGENCY'])
  const business = await prisma.business.findUnique({ where: { ownerId: user.id } })
  if (!business) throw new ApiError(404, 'not_found', 'Business profile not found.')
  return {
    role: roleFor(user.role), approval: approvalFor(business.approval),
    profile: {
      id: business.id, name: business.name, logoUrl: business.logoUrl ?? undefined,
      about: business.about, address: business.address, area: business.area,
      phone: business.phone, whatsapp: business.whatsapp,
    },
  }
})

app.get('/api/v1/enquiries', async (request) => {
  const user = await requireUser(request, ['CUSTOMER'])
  const enquiries = await prisma.enquiry.findMany({
    where: { customerId: user.id }, orderBy: { createdAt: 'desc' },
    include: { customer: { select: { name: true } }, offer: { include: { seller: true, vehicle: { include: { brand: { select: { id: true, name: true } } } } } } },
  })
  return enquiries.map(enquiryView)
})

app.post('/api/v1/enquiries', async (request, reply) => {
  const user = await requireUser(request, ['CUSTOMER'])
  const input = parseBody(enquirySchema, request.body)
  const offer = await prisma.offer.findUnique({ where: { id: input.offerId }, include: { seller: true } })
  if (!offer || offer.seller.approval !== 'APPROVED' || !offer.available || offer.quantity < 1) {
    throw new ApiError(404, 'not_found', 'This offer is not currently available.')
  }
  if (offer.mode === 'RENT' && (!input.startDate || !input.days || input.startDate < todayUtc())) {
    throw new ApiError(400, 'invalid', 'Choose a future or current rental date and a duration.')
  }
  const enquiry = await prisma.enquiry.create({
    data: { customerId: user.id, offerId: offer.id, startDate: input.startDate ? dateValue(input.startDate) : null, days: input.days ?? null },
    include: { customer: { select: { name: true } }, offer: { include: { seller: true, vehicle: { include: { brand: { select: { id: true, name: true } } } } } } },
  })
  return reply.code(201).send(enquiryView(enquiry))
})

app.get('/api/v1/business/sale-enquiries', async (request) => {
  const user = await requireUser(request, ['DEALERSHIP'])
  const business = await prisma.business.findUnique({ where: { ownerId: user.id } })
  if (!business || business.approval !== 'APPROVED') throw new ApiError(403, 'forbidden', 'An approved dealership is required.')
  const enquiries = await prisma.enquiry.findMany({
    where: { offer: { sellerId: business.id, mode: 'BUY' }, saleClaim: null },
    orderBy: { createdAt: 'desc' },
    include: { customer: { select: { name: true } }, offer: { include: { seller: true, vehicle: { include: { brand: { select: { id: true, name: true } } } } } } },
  })
  return enquiries.map(enquiryView)
})

app.post('/api/v1/business/sale-enquiries/:enquiryId/attest', async (request, reply) => {
  const user = await requireUser(request, ['DEALERSHIP'])
  const business = await prisma.business.findUnique({ where: { ownerId: user.id } })
  if (!business || business.approval !== 'APPROVED') throw new ApiError(403, 'forbidden', 'An approved dealership is required.')
  const { saleDate } = parseBody(saleDateSchema, request.body)
  if (saleDate > todayUtc()) throw new ApiError(400, 'invalid', 'The completed sale date cannot be in the future.')
  const { enquiryId } = request.params as { enquiryId: string }
  const enquiry = await prisma.enquiry.findUnique({ where: { id: enquiryId }, include: { offer: true } })
  if (!enquiry || enquiry.offer.sellerId !== business.id || enquiry.offer.mode !== 'BUY') {
    throw new ApiError(403, 'forbidden', 'You can confirm only your own dealership’s buy enquiry.')
  }
  const claim = await prisma.saleClaim.create({
    data: {
      enquiryId: enquiry.id, customerId: enquiry.customerId, sellerId: business.id,
      offerId: enquiry.offerId, vehicleId: enquiry.offer.vehicleId, saleDate: dateValue(saleDate),
    }, include: saleClaimInclude,
  })
  return reply.code(201).send(saleClaimView(claim))
})

app.get('/api/v1/sale-claims', async (request) => {
  const user = await requireUser(request, ['CUSTOMER'])
  const claims = await prisma.saleClaim.findMany({ where: { customerId: user.id }, orderBy: { createdAt: 'desc' }, include: saleClaimInclude })
  return claims.map(saleClaimView)
})

app.post('/api/v1/sale-claims/:claimId/confirm', async (request) => {
  const user = await requireUser(request, ['CUSTOMER'])
  const { purchased } = parseBody(confirmSchema, request.body)
  const { claimId } = request.params as { claimId: string }
  const changed = await prisma.saleClaim.updateMany({
    where: { id: claimId, customerId: user.id, status: 'AWAITING_CUSTOMER' },
    data: { status: purchased ? 'VERIFIED' : 'DISPUTED', customerRespondedAt: new Date() },
  })
  if (changed.count === 0) {
    const claim = await prisma.saleClaim.findUnique({ where: { id: claimId }, select: { customerId: true } })
    if (!claim) throw new ApiError(404, 'not_found', 'Sale confirmation not found.')
    if (claim.customerId !== user.id) throw new ApiError(403, 'forbidden', 'This sale confirmation belongs to another customer.')
    throw new ApiError(409, 'invalid', 'This sale confirmation has already been answered.')
  }
  return { status: purchased ? 'verified' : 'disputed' }
})

app.get('/api/v1/admin/sale-claims', async (request) => {
  await requireUser(request, ['ADMIN'])
  const claims = await prisma.saleClaim.findMany({ where: { status: 'DISPUTED' }, orderBy: { createdAt: 'desc' }, include: saleClaimInclude })
  return claims.map(saleClaimView)
})

app.post('/api/v1/admin/sale-claims/:claimId/resolve', async (request) => {
  const admin = await requireUser(request, ['ADMIN'])
  const { verified } = parseBody(resolveSchema, request.body)
  const { claimId } = request.params as { claimId: string }
  await prisma.$transaction(async (tx) => {
    const changed = await tx.saleClaim.updateMany({
      where: { id: claimId, status: 'DISPUTED' },
      data: { status: verified ? 'VERIFIED' : 'REJECTED', adminResolvedAt: new Date() },
    })
    if (changed.count === 0) throw new ApiError(409, 'invalid', 'Only a disputed sale can be resolved here.')
    await tx.adminLog.create({ data: { adminId: admin.id, action: `${verified ? 'Verified' : 'Rejected'} disputed sale ${claimId}` } })
  })
  return { status: verified ? 'verified' : 'rejected' }
})

app.get('/api/v1/vehicles/:vehicleId/reviews', async (request) => {
  const { vehicleId } = request.params as { vehicleId: string }
  const user = await currentUser(request)
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId }, select: { id: true } })
  if (!vehicle) throw new ApiError(404, 'not_found', 'Vehicle not found.')
  const [reviews, eligible] = await Promise.all([
    prisma.vehicleReview.findMany({ where: { vehicleId }, orderBy: { createdAt: 'desc' }, include: { customer: { select: { name: true, avatarUrl: true } } } }),
    user?.role === 'CUSTOMER' ? prisma.saleClaim.findFirst({ where: { customerId: user.id, vehicleId, status: 'VERIFIED' }, select: { id: true } }) : null,
  ])
  const average = reviews.length ? Math.round(reviews.reduce((total, review) => total + review.rating, 0) / reviews.length * 10) / 10 : undefined
  return {
    reviews: reviews.map((review) => ({
      id: review.id, authorId: review.customerId, author: review.customer.name,
      avatarUrl: review.customer.avatarUrl ?? undefined, rating: review.rating,
      text: review.text, createdAt: review.createdAt.toISOString(), verifiedBuyer: true as const,
    })),
    average, ratingMax: 5, canReview: !!eligible,
  }
})

app.put('/api/v1/vehicles/:vehicleId/review', async (request, reply) => {
  const user = await requireUser(request, ['CUSTOMER'])
  const { vehicleId } = request.params as { vehicleId: string }
  const input = parseBody(reviewSchema, request.body)
  const purchase = await prisma.saleClaim.findFirst({ where: { customerId: user.id, vehicleId, status: 'VERIFIED' } })
  if (!purchase) throw new ApiError(403, 'forbidden', 'Only a verified buyer can review this vehicle.')
  await prisma.vehicleReview.upsert({
    where: { customerId_vehicleId: { customerId: user.id, vehicleId } },
    create: { customerId: user.id, vehicleId, saleClaimId: purchase.id, rating: input.rating, text: input.text },
    update: { saleClaimId: purchase.id, rating: input.rating, text: input.text },
  })
  return reply.code(204).send()
})

app.get('/api/v1/sellers/:sellerId/reviews', async (request) => {
  const { sellerId } = request.params as { sellerId: string }
  const user = await currentUser(request)
  const seller = await prisma.business.findUnique({ where: { id: sellerId }, select: { id: true, kind: true } })
  if (!seller || seller.kind !== 'DEALERSHIP') throw new ApiError(404, 'not_found', 'Dealership not found.')
  const [reviews, eligible] = await Promise.all([
    prisma.sellerReview.findMany({ where: { sellerId }, orderBy: { createdAt: 'desc' }, include: { customer: { select: { name: true } } } }),
    user?.role === 'CUSTOMER' ? prisma.saleClaim.findFirst({ where: { customerId: user.id, sellerId, status: 'VERIFIED' }, select: { id: true } }) : null,
  ])
  const average = reviews.length ? Math.round(reviews.reduce((total, review) => total + review.rating, 0) / reviews.length * 10) / 10 : undefined
  return {
    reviews: reviews.map((review) => ({ id: review.id, author: review.customer.name, rating: review.rating, text: review.text, createdAt: review.createdAt.toISOString() })),
    average, ratingMax: 5, canReview: !!eligible,
  }
})

app.put('/api/v1/sellers/:sellerId/review', async (request, reply) => {
  const user = await requireUser(request, ['CUSTOMER'])
  const { sellerId } = request.params as { sellerId: string }
  const input = parseBody(reviewSchema, request.body)
  const seller = await prisma.business.findUnique({ where: { id: sellerId }, select: { id: true, kind: true } })
  if (!seller || seller.kind !== 'DEALERSHIP') throw new ApiError(404, 'not_found', 'Dealership not found.')
  const purchase = await prisma.saleClaim.findFirst({ where: { customerId: user.id, sellerId, status: 'VERIFIED' } })
  if (!purchase) throw new ApiError(403, 'forbidden', 'Only a verified buyer can review this dealership.')
  await prisma.sellerReview.upsert({
    where: { customerId_sellerId: { customerId: user.id, sellerId } },
    create: { customerId: user.id, sellerId, saleClaimId: purchase.id, rating: input.rating, text: input.text },
    update: { saleClaimId: purchase.id, rating: input.rating, text: input.text },
  })
  return reply.code(204).send()
})

app.addHook('onClose', async () => prisma.$disconnect())

try {
  await prisma.$connect()
  await app.listen({ port, host })
} catch (error) {
  app.log.error(error)
  await prisma.$disconnect()
  process.exitCode = 1
}
