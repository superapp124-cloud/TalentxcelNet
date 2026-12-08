export interface CloudflareEmailBinding {
  send(message: {
    to: string | string[]
    from: string | { email: string; name?: string }
    replyTo?: string | { email: string; name?: string }
    subject: string
    html?: string
    text?: string
  }): Promise<{ messageId?: string } | void>
}

export type EmailCategory = 'transactional' | 'security' | 'marketing'

export interface SendEmailInput {
  to: string
  subject: string
  html: string
  text: string
  category: EmailCategory
  idempotencyKey?: string
  replyTo?: string
}

export interface SendEmailResult {
  accepted: boolean
  messageId?: string
  deduplicated?: boolean
  error?: string
}
