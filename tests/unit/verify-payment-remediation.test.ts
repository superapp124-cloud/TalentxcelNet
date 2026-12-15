// @vitest-environment node
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const mockGetUser = vi.fn()
const mockGrantEntitlement = vi.fn()
const mockRecordFunnelEvent = vi.fn()
const mockVerifyPaymentSignature = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}))

vi.mock('@/lib/commerce/razorpay', () => ({
  verifyPaymentSignature: (...args: unknown[]) => mockVerifyPaymentSignature(...args),
}))

vi.mock('@/lib/commerce/entitlements', () => ({
  grantEntitlement: (...args: unknown[]) => mockGrantEntitlement(...args),
  recordFunnelEvent: (...args: unknown[]) => mockRecordFunnelEvent(...args),
}))

vi.mock('@/lib/email/service', () => ({
  sendPaymentSuccessEmail: vi.fn().mockResolvedValue({ accepted: true }),
}))

import { POST } from '@/app/api/checkout/verify-payment/route'

describe('POST /api/checkout/verify-payment — Stage 2 Remediation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockVerifyPaymentSignature.mockReturnValue(true)
    mockRecordFunnelEvent.mockResolvedValue(undefined)
  })

  it('resolves authenticated userId from Supabase when userId is omitted', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth_user_123' } } })
    mockGrantEntitlement.mockResolvedValue({
      orderNumber: 'ORD_AUTH_1',
      userId: 'auth_user_123',
      productId: 'prod_assess_preboard_49',
    })

    const req = new NextRequest('https://talentxcel.net/api/checkout/verify-payment', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        orderNumber: 'ORD_AUTH_1',
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_123',
        razorpaySignature: 'sig_123',
        productId: 'prod_assess_preboard_49',
        customerEmail: 'arsh.wani@gmail.com',
      }),
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(mockGrantEntitlement).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'auth_user_123',
        email: 'arsh.wani@gmail.com',
      })
    )
  })

  it('preserves guest checkout when userId is omitted and no Supabase session exists', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } })
    mockGrantEntitlement.mockResolvedValue({
      orderNumber: 'ORD_GUEST_1',
      userId: 'guest@example.com',
      productId: 'prod_assess_preboard_49',
    })

    const req = new NextRequest('https://talentxcel.net/api/checkout/verify-payment', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        orderNumber: 'ORD_GUEST_1',
        razorpayOrderId: 'order_456',
        razorpayPaymentId: 'pay_456',
        razorpaySignature: 'sig_456',
        productId: 'prod_assess_preboard_49',
        customerEmail: 'guest@example.com',
      }),
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(mockGrantEntitlement).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: undefined,
        email: 'guest@example.com',
      })
    )
  })

  it('handles duplicate verification idempotently without error', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'auth_user_123' } } })
    mockGrantEntitlement.mockResolvedValue({
      orderNumber: 'ORD_DUP_1',
      userId: 'auth_user_123',
      productId: 'prod_assess_preboard_49',
    })

    const payload = JSON.stringify({
      orderNumber: 'ORD_DUP_1',
      razorpayOrderId: 'order_789',
      razorpayPaymentId: 'pay_789',
      razorpaySignature: 'sig_789',
      productId: 'prod_assess_preboard_49',
    })

    const r1 = await POST(
      new NextRequest('https://talentxcel.net/api/checkout/verify-payment', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload,
      })
    )
    const r2 = await POST(
      new NextRequest('https://talentxcel.net/api/checkout/verify-payment', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload,
      })
    )
    expect(r1.status).toBe(200)
    expect(r2.status).toBe(200)
  })
})
