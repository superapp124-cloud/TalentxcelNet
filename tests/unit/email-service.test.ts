// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { sendTransactionalEmail } from '@/lib/email/service'
import {
  buildPaymentFailedEmail,
  buildPaymentSuccessEmail,
  buildRefundCompletedEmail,
  buildWelcomeEmail,
} from '@/lib/email/templates'
import { isValidEmailAddress, sanitizeHeaderText } from '@/lib/email/validation'
import type { CloudflareEmailBinding } from '@/lib/email/types'

describe('Cloudflare Email Sending Service', () => {
  it('validates email addresses and blocks header injection', () => {
    expect(isValidEmailAddress('arsh.wani@gmail.com')).toBe(true)
    expect(isValidEmailAddress('invalid-email')).toBe(false)
    expect(isValidEmailAddress("test@example.com\r\nBcc: evil@attacker.com")).toBe(false)
    expect(sanitizeHeaderText("Hello\r\nBcc: evil")).toBe('Hello Bcc: evil')
  })

  it('sends transactional email via Cloudflare EMAIL binding and deduplicates idempotency keys', async () => {
    const sendMock = vi.fn().mockResolvedValue({ messageId: 'cf-msg-123' })
    const mockBinding: CloudflareEmailBinding = { send: sendMock }

    const tpl = buildWelcomeEmail({ name: 'Arshid' })
    const res1 = await sendTransactionalEmail(
      {
        to: 'arsh.wani@gmail.com',
        ...tpl,
        category: 'transactional',
        idempotencyKey: 'test-welcome-dedup-1',
      },
      mockBinding
    )

    expect(res1.accepted).toBe(true)
    expect(res1.messageId).toBe('cf-msg-123')
    expect(sendMock).toHaveBeenCalledTimes(1)

    const res2 = await sendTransactionalEmail(
      {
        to: 'arsh.wani@gmail.com',
        ...tpl,
        category: 'transactional',
        idempotencyKey: 'test-welcome-dedup-1',
      },
      mockBinding
    )

    expect(res2.accepted).toBe(true)
    expect(res2.deduplicated).toBe(true)
    expect(sendMock).toHaveBeenCalledTimes(1)
  })

  it('handles missing EMAIL binding and Cloudflare send failures gracefully', async () => {
    const resMissing = await sendTransactionalEmail(
      {
        to: 'arsh.wani@gmail.com',
        subject: 'Test',
        html: '<p>Test</p>',
        text: 'Test',
        category: 'transactional',
      },
      null
    )
    expect(resMissing.accepted).toBe(false)
    expect(resMissing.error).toContain('unavailable')

    const failingBinding: CloudflareEmailBinding = {
      send: vi.fn().mockRejectedValue(new Error('Cloudflare Email quota exceeded')),
    }
    const resFail = await sendTransactionalEmail(
      {
        to: 'arsh.wani@gmail.com',
        subject: 'Test',
        html: '<p>Test</p>',
        text: 'Test',
        category: 'transactional',
      },
      failingBinding
    )
    expect(resFail.accepted).toBe(false)
    expect(resFail.error).toContain('quota exceeded')
  })

  it('renders mobile-friendly HTML and plain-text templates for payment & refund events', () => {
    const pay = buildPaymentSuccessEmail({
      customerName: 'Arshid',
      orderNumber: 'ORD_101',
      paymentId: 'pay_999',
      productName: '30-Day Exam Pack',
      amountRupees: 49,
    })
    expect(pay.html).toContain('ORD_101')
    expect(pay.html).toContain('pay_999')
    expect(pay.text).toContain('INR 49')

    const failed = buildPaymentFailedEmail({ orderNumber: 'ORD_102' })
    expect(failed.html).toContain('ORD_102')

    const refund = buildRefundCompletedEmail({ orderNumber: 'ORD_103' })
    expect(refund.text).toContain('ORD_103')
  })
})
