function wrapEmailHtml(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:20px 24px;background-color:#0B1E48;border-bottom:3px solid #245BFF;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <img src="https://talentxcel.net/brand/talentxcel-logo.png" alt="TalentXcel" height="28" style="display:block;height:28px;width:auto;" />
                  </td>
                  <td align="right" style="font-size:11px;font-weight:600;color:#93C5FD;letter-spacing:0.04em;">
                    SSB · NDA · BOARDS 2027
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;font-size:14px;line-height:1.6;color:#334155;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;line-height:1.5;">
              TalentXcel.net · Transactional Notification<br />
              Need help? Visit <a href="https://talentxcel.net/contact" style="color:#245BFF;text-decoration:none;">talentxcel.net/contact</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function buildWelcomeEmail(params: { name?: string; dashboardUrl?: string }) {
  const displayName = params.name?.trim() || 'Learner'
  const url = params.dashboardUrl || 'https://talentxcel.net/dashboard'
  const subject = 'Welcome to TalentXcel — Your Account is Ready'
  const html = wrapEmailHtml(
    subject,
    `<h1 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Welcome to TalentXcel, ${displayName}</h1>
     <p style="margin:0 0 16px;">Your TalentXcel.net account is active. You can now run timed SSB/NDA psychological drills, board practice tests, and track your readiness score.</p>
     <p style="margin:0 0 20px;">
       <a href="${url}" style="display:inline-block;background-color:#245BFF;color:#FFFFFF;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:10px;font-size:14px;">Open Your Dashboard</a>
     </p>`
  )
  const text = `Welcome to TalentXcel, ${displayName}!\n\nYour TalentXcel.net account is active. Open your dashboard: ${url}`
  return { subject, html, text }
}

export function buildPaymentSuccessEmail(params: {
  customerName?: string
  orderNumber: string
  paymentId: string
  productName: string
  amountRupees: number
}) {
  const name = params.customerName?.trim() || 'Learner'
  const subject = `Payment Confirmed — ${params.productName} (${params.orderNumber})`
  const html = wrapEmailHtml(
    subject,
    `<h1 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Payment Successful</h1>
     <p style="margin:0 0 16px;">Hi ${name}, thank you for your payment. Your access is now unlocked.</p>
     <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;margin-bottom:20px;font-size:13px;">
       <tr><td style="color:#64748B;">Order ID</td><td style="font-weight:600;color:#0F172A;">${params.orderNumber}</td></tr>
       <tr><td style="color:#64748B;">Transaction ID</td><td style="font-weight:600;color:#0F172A;">${params.paymentId}</td></tr>
       <tr><td style="color:#64748B;">Plan / Pack</td><td style="font-weight:600;color:#0F172A;">${params.productName}</td></tr>
       <tr><td style="color:#64748B;">Amount Paid</td><td style="font-weight:600;color:#059669;">₹${params.amountRupees}</td></tr>
     </table>
     <p style="margin:0;">
       <a href="https://talentxcel.net/dashboard" style="display:inline-block;background-color:#245BFF;color:#FFFFFF;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:10px;font-size:14px;">Access Unlocked Tests</a>
     </p>`
  )
  const text = `Payment Successful\nHi ${name},\nOrder ID: ${params.orderNumber}\nTransaction ID: ${params.paymentId}\nPack: ${params.productName}\nAmount Paid: INR ${params.amountRupees}\n\nAccess your unlocked tests: https://talentxcel.net/dashboard`
  return { subject, html, text }
}

export function buildPaymentFailedEmail(params: { orderNumber?: string; reason?: string }) {
  const subject = `Your TalentXcel Scorecard is Waiting — Complete Your Unlock`
  const html = wrapEmailHtml(
    subject,
    `<h1 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Your Test Results Are Saved &amp; Waiting</h1>
     <p style="margin:0 0 12px;">Your recent payment attempt${params.orderNumber ? ` for order <strong>${params.orderNumber}</strong>` : ''} did not complete, and <strong>no amount was charged</strong>.</p>
     <p style="margin:0 0 20px;color:#475569;">Complete your quick UPI unlock in 10 seconds to reveal your full percentile, step-by-step solutions, and 60+ timed drills.</p>
     <p style="margin:0;">
       <a href="https://talentxcel.net/plans" style="display:inline-block;background-color:#245BFF;color:#FFFFFF;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:14px;">Complete Unlock &amp; View Results</a>
     </p>`
  )
  const text = `Your Test Results Are Saved & Waiting\nYour recent payment attempt${params.orderNumber ? ` for order ${params.orderNumber}` : ''} did not complete (no amount charged). Complete your unlock at https://talentxcel.net/plans`
  return { subject, html, text }
}

export function buildRefundCompletedEmail(params: { orderNumber?: string; paymentId?: string }) {
  const subject = `Refund Processed${params.orderNumber ? ` (${params.orderNumber})` : ''}`
  const html = wrapEmailHtml(
    subject,
    `<h1 style="margin:0 0 12px;font-size:20px;color:#0F172A;">Refund Processed</h1>
     <p style="margin:0 0 16px;">Your refund${params.orderNumber ? ` for order <strong>${params.orderNumber}</strong>` : ''} has been processed. It will reflect in your original payment method within 5–7 business days.</p>`
  )
  const text = `Refund Processed\nYour refund${params.orderNumber ? ` for order ${params.orderNumber}` : ''} has been processed.`
  return { subject, html, text }
}
