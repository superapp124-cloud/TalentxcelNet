const EMAIL_REGEX = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
const HEADER_INJECTION_REGEX = /[\r\n]/

const SENT_IDEMPOTENCY_KEYS = new Map<string, number>()
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

export function isValidEmailAddress(email: string | undefined | null): email is string {
  if (!email || typeof email !== 'string') return false
  const trimmed = email.trim()
  if (trimmed.length > 254 || HEADER_INJECTION_REGEX.test(trimmed)) return false
  return EMAIL_REGEX.test(trimmed)
}

export function sanitizeHeaderText(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim()
}

export function isDuplicateEmailKey(key: string | undefined): boolean {
  if (!key) return false
  const existing = SENT_IDEMPOTENCY_KEYS.get(key)
  if (!existing) return false
  if (Date.now() - existing > IDEMPOTENCY_TTL_MS) {
    SENT_IDEMPOTENCY_KEYS.delete(key)
    return false
  }
  return true
}

export function markEmailKeySent(key: string | undefined): void {
  if (!key) return
  if (SENT_IDEMPOTENCY_KEYS.size > 5000) {
    const oldest = SENT_IDEMPOTENCY_KEYS.keys().next().value
    if (oldest) SENT_IDEMPOTENCY_KEYS.delete(oldest)
  }
  SENT_IDEMPOTENCY_KEYS.set(key, Date.now())
}
