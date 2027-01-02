import { createHmac, randomBytes } from 'node:crypto'
import argon2 from 'argon2'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { prisma } from './db.js'

export const sessionCookie = 'safargo_session'
const sessionDays = 14

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message)
  }
}

const tokenDigest = (token: string) => createHmac('sha256', process.env.SESSION_SECRET ?? 'local-only').update(token).digest('hex')

export function publicUser(user: {
  id: string; name: string; email: string; role: string; phone: string; address: string; avatarUrl: string | null; banned: boolean; business?: { id: string } | null
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.toLowerCase(),
    phone: user.phone,
    address: user.address,
    avatarUrl: user.avatarUrl ?? undefined,
    banned: user.banned,
    businessId: user.business?.id,
  }
}

export async function currentUser(request: FastifyRequest) {
  const token = request.cookies?.[sessionCookie]
  if (!token) return null
  const session = await prisma.session.findUnique({ where: { tokenHash: tokenDigest(token) }, include: { user: { include: { business: true } } } })
  if (!session) return null
  if (session.expiresAt <= new Date() || session.user.banned) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined)
    return null
  }
  return session.user
}

export async function requireUser(request: FastifyRequest, allowed?: string[]) {
  const user = await currentUser(request)
  if (!user) throw new ApiError(401, 'unauthenticated', 'Sign in to continue.')
  if (allowed?.length && !allowed.includes(user.role)) throw new ApiError(403, 'forbidden', 'Your account does not have access to this.')
  return user
}

export async function startSession(reply: FastifyReply, userId: string) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + sessionDays * 86_400_000)
  await prisma.session.create({ data: { tokenHash: tokenDigest(token), userId, expiresAt } })
  reply.setCookie(sessionCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
}

export async function endSession(request: FastifyRequest, reply: FastifyReply) {
  const token = request.cookies?.[sessionCookie]
  if (token) await prisma.session.deleteMany({ where: { tokenHash: tokenDigest(token) } })
  reply.clearCookie(sessionCookie, { path: '/' })
}

export const hashPassword = (password: string) => argon2.hash(password, { type: argon2.argon2id })
export const verifyPassword = (hash: string, password: string) => argon2.verify(hash, password)
