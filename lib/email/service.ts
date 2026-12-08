import type { CloudflareEmailBinding, SendEmailInput, SendEmailResult } from './types'
import {
  isDuplicateEmailKey,
  isValidEmailAddress,
  markEmailKeySent,
  sanitizeHeaderText,
} from './validation'
import {
  buildPaymentFailedEmail,
  buildPaymentSuccessEmail,
  buildRefundCompletedEmail,
  buildWelcomeEmail,
} from './templates'

export const SENDER_IDENTITY = {
  name: 'TalentXcel',
  address: 'welcome@talentxcel.net',
} as const

function getEmailBinding(): CloudflareEmailBinding | null {
  const g = globalThis as Record<string, unknown>
  if (g.__CF_EMAIL_BINDING__ && typeof (g.__CF_EMAIL_BINDING__ as CloudflareEmailBinding).send === 'function') {
    return g.__CF_EMAIL_BINDING__ as CloudflareEmailBinding
  }
  return null
}

export async function sendTransactionalEmail(
  input: SendEmailInput,
  bindingOverride?: CloudflareEmailBinding | null
): Promise<SendEmailResult> {
  if (!isValidEmailAddress(input.to)) {
    return { accepted: false, error: 'Invalid recipient email address' }
  }

  if (isDuplicateEmailKey(input.idempotencyKey)) {
    return { accepted: true, deduplicated: true }
  }

  const binding = bindingOverride !== undefined ? bindingOverride : getEmailBinding()
  if (!binding) {
    console.warn('[EmailService] Cloudflare EMAIL binding is unavailable; skipping send.')
    return { accepted: false, error: 'EMAIL binding unavailable' }
  }

  try {
    const res = await binding.send({
      to: input.to.trim(),
      from: `${SENDER_IDENTITY.name} <${SENDER_IDENTITY.address}>`,
      ...(input.replyTo && isValidEmailAddress(input.replyTo) ? { replyTo: input.replyTo.trim() } : {}),
      subject: sanitizeHeaderText(input.subject),
      html: input.html,
      text: input.text,
    })

    markEmailKeySent(input.idempotencyKey)
    const messageId = res && typeof res === 'object' && 'messageId' in res ? res.messageId : undefined
    console.info(`[EmailService] Sent (${input.category}) messageId=${messageId ?? 'accepted'}`)
    return { accepted: true, messageId }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown email send error'
    console.error(`[EmailService] Failed (${input.category}):`, msg)
    return { accepted: false, error: msg }
  }
}

export async function sendWelcomeEmail(params: { to: string; name?: string }) {
  const tpl = buildWelcomeEmail({ name: params.name })
  return sendTransactionalEmail({
    to: params.to,
    ...tpl,
    category: 'transactional',
    idempotencyKey: `welcome:${params.to.toLowerCase()}`,
  })
}

export async function sendPaymentSuccessEmail(params: {
  to: string
  customerName?: string
  orderNumber: string
  paymentId: string
  productName: string
  amountRupees: number
}) {
  const tpl = buildPaymentSuccessEmail(params)
  return sendTransactionalEmail({
    to: params.to,
    ...tpl,
    category: 'transactional',
    idempotencyKey: `pay_success:${params.orderNumber}:${params.paymentId}`,
  })
}

export async function sendPaymentFailedEmail(params: {
  to: string
  orderNumber?: string
  reason?: string
}) {
  const tpl = buildPaymentFailedEmail(params)
  return sendTransactionalEmail({
    to: params.to,
    ...tpl,
    category: 'transactional',
    idempotencyKey: params.orderNumber ? `pay_failed:${params.orderNumber}` : undefined,
  })
}

export async function sendRefundCompletedEmail(params: {
  to: string
  orderNumber?: string
  paymentId?: string
}) {
  const tpl = buildRefundCompletedEmail(params)
  return sendTransactionalEmail({
    to: params.to,
    ...tpl,
    category: 'transactional',
    idempotencyKey: params.orderNumber ? `refund:${params.orderNumber}` : undefined,
  })
}
