import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'

const port = Number(process.env.SMOKE_API_PORT ?? 3101)
const baseUrl = process.env.SMOKE_API_URL ?? `http://127.0.0.1:${port}`
const password = 'safargo-ci-test-password'
const email = `ci-${randomUUID()}@example.test`

const server = spawn(process.execPath, ['dist/server.js'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'test' },
  stdio: ['ignore', 'inherit', 'inherit'],
})

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitForHealth() {
  const until = Date.now() + 30_000
  let lastError
  while (Date.now() < until) {
    if (server.exitCode !== null) throw new Error(`API exited before becoming healthy (${server.exitCode}).`)
    try {
      const response = await fetch(`${baseUrl}/health`)
      if (response.ok) return
      lastError = new Error(`Health returned HTTP ${response.status}.`)
    } catch (error) {
      lastError = error
    }
    await pause(500)
  }
  throw new Error(`API did not become healthy: ${lastError?.message ?? 'timeout'}`)
}

async function request(path, { method = 'GET', cookie, body, authenticatedMutation = false } = {}) {
  const headers = {}
  if (cookie) headers.Cookie = cookie
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (authenticatedMutation) headers['X-SafarGo-Request'] = '1'
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = response.status === 204 ? '' : await response.text()
  let data
  if (text) {
    try { data = JSON.parse(text) } catch { data = text }
  }
  return { response, data }
}

function sessionCookie(response) {
  const header = response.headers.get('set-cookie')
  const cookie = header?.split(';', 1)[0]
  assert.ok(cookie?.startsWith('safargo_session='), 'Expected the API to issue a SafarGo session cookie.')
  return cookie
}

async function signIn(emailAddress, passwordValue) {
  const { response, data } = await request('/api/v1/auth/sign-in', {
    method: 'POST', body: { email: emailAddress, password: passwordValue },
  })
  assert.equal(response.status, 200, `Sign-in failed: ${JSON.stringify(data)}`)
  return { user: data, cookie: sessionCookie(response) }
}

async function signOut(cookie) {
  const { response, data } = await request('/api/v1/auth/session', {
    method: 'DELETE', cookie, authenticatedMutation: true,
  })
  assert.equal(response.status, 204, `Sign-out failed: ${JSON.stringify(data)}`)
}

try {
  await waitForHealth()

  const health = await request('/health')
  assert.deepEqual(health.data, { status: 'ok', database: 'connected' })

  const anonymous = await request('/api/v1/enquiries')
  assert.equal(anonymous.response.status, 401, 'Protected customer routes should reject anonymous requests.')

  const registration = await request('/api/v1/auth/register', {
    method: 'POST',
    body: { role: 'customer', name: 'CI Customer', email, phone: '', password },
  })
  assert.equal(registration.response.status, 201, `Registration failed: ${JSON.stringify(registration.data)}`)
  assert.equal(registration.data.email, email)
  assert.equal('passwordHash' in registration.data, false, 'Public user responses must not expose password hashes.')
  let customerCookie = sessionCookie(registration.response)

  const self = await request('/api/v1/auth/me', { cookie: customerCookie })
  assert.equal(self.response.status, 200)
  assert.equal(self.data.id, registration.data.id)

  const profile = await request('/api/v1/me', {
    method: 'PATCH', cookie: customerCookie, authenticatedMutation: true,
    body: { name: 'CI Customer Updated', phone: '+1 202 555 0199', address: 'Test Street', avatarUrl: undefined },
  })
  assert.equal(profile.response.status, 200, `Profile update failed: ${JSON.stringify(profile.data)}`)
  assert.equal(profile.data.name, 'CI Customer Updated')

  const enquiry = await request('/api/v1/enquiries', {
    method: 'POST', cookie: customerCookie, authenticatedMutation: true,
    body: { offerId: 'offer-corolla' },
  })
  assert.equal(enquiry.response.status, 201, `Enquiry creation failed: ${JSON.stringify(enquiry.data)}`)
  const enquiryId = enquiry.data.id
  await signOut(customerCookie)

  const dealership = await signIn('dealer@example.com', process.env.DEMO_PASSWORD ?? 'safargo-dev-only')
  const dealershipEnquiries = await request('/api/v1/business/sale-enquiries', { cookie: dealership.cookie })
  assert.equal(dealershipEnquiries.response.status, 200)
  assert.ok(dealershipEnquiries.data.some((item) => item.id === enquiryId), 'Dealership should see its own buy enquiry.')

  const attestation = await request(`/api/v1/business/sale-enquiries/${enquiryId}/attest`, {
    method: 'POST', cookie: dealership.cookie, authenticatedMutation: true,
    body: { saleDate: new Date().toISOString().slice(0, 10) },
  })
  assert.equal(attestation.response.status, 201, `Sale attestation failed: ${JSON.stringify(attestation.data)}`)
  assert.equal(attestation.data.status, 'awaiting_customer')
  await signOut(dealership.cookie)

  const customer = await signIn(email, password)
  customerCookie = customer.cookie
  const claims = await request('/api/v1/sale-claims', { cookie: customerCookie })
  assert.equal(claims.response.status, 200)
  const claim = claims.data.find((item) => item.id === attestation.data.id)
  assert.ok(claim, 'Customer should see the dealership sale attestation.')

  const confirmation = await request(`/api/v1/sale-claims/${claim.id}/confirm`, {
    method: 'POST', cookie: customerCookie, authenticatedMutation: true,
    body: { purchased: true },
  })
  assert.equal(confirmation.response.status, 200, `Sale confirmation failed: ${JSON.stringify(confirmation.data)}`)
  assert.equal(confirmation.data.status, 'verified')

  const review = await request('/api/v1/vehicles/corolla/review', {
    method: 'PUT', cookie: customerCookie, authenticatedMutation: true,
    body: { rating: 5, text: 'CI verified buyer review.' },
  })
  assert.equal(review.response.status, 204, `Verified buyer review failed: ${JSON.stringify(review.data)}`)

  const reviews = await request('/api/v1/vehicles/corolla/reviews', { cookie: customerCookie })
  assert.equal(reviews.response.status, 200)
  assert.equal(reviews.data.canReview, true)
  assert.ok(reviews.data.reviews.some((item) => item.authorId === customer.user.id && item.text === 'CI verified buyer review.'))

  await signOut(customerCookie)
  console.info('SafarGo API smoke flow passed: health, auth, profile, enquiry, dealership attestation, buyer confirmation, and verified review.')
} finally {
  if (server.exitCode === null) {
    server.kill('SIGTERM')
    await Promise.race([once(server, 'exit'), pause(3_000)])
  }
}
