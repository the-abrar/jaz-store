function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout(title: string, body: string): string {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#0b0f1a;font-family:Arial,sans-serif;color:#e5e7eb;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#121827;border:1px solid #263043;border-radius:12px;padding:32px;">
            <tr>
              <td>
                <div style="font-size:22px;font-weight:700;color:#ffffff;margin-bottom:8px;">JAz Store</div>
                <div style="font-size:18px;font-weight:600;color:#ffffff;margin-bottom:20px;">${escapeHtml(title)}</div>
                ${body}
                <hr style="border:none;border-top:1px solid #263043;margin:28px 0 16px;" />
                <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.6;">
                  JAz Store Sri Lanka. This is a transactional message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function formatLkr(amount: number): string {
  return `LKR ${Number(amount).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function welcomeEmail(name: string): { subject: string; html: string; text: string } {
  const safeName = escapeHtml(name || 'there');
  const subject = 'Welcome to JAz Store';
  const html = layout(
    'Welcome to JAz Store',
    `<p style="margin:0 0 12px;line-height:1.7;">Hi ${safeName},</p>
     <p style="margin:0 0 12px;line-height:1.7;">Your JAz Store account is ready. You can browse products, place orders, and track deliveries from your account.</p>
     <p style="margin:0;line-height:1.7;">If you did not create this account, you can ignore this email.</p>`,
  );
  const text = `Hi ${name || 'there'},\n\nYour JAz Store account is ready. You can browse products, place orders, and track deliveries from your account.\n\nIf you did not create this account, you can ignore this email.`;
  return { subject, html, text };
}

export function orderConfirmationEmail(input: {
  customerName: string;
  orderNumber: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  total: number;
  orderUrl?: string;
}): { subject: string; html: string; text: string } {
  const subject = `Order confirmed: ${input.orderNumber}`;
  const rows = input.items
    .map(
      (item) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #1f2937;">${escapeHtml(item.name)}</td>
          <td style="padding:8px 0;border-bottom:1px solid #1f2937;text-align:center;">${item.quantity}</td>
          <td style="padding:8px 0;border-bottom:1px solid #1f2937;text-align:right;">${formatLkr(item.price * item.quantity)}</td>
        </tr>`,
    )
    .join('');

  const html = layout(
    'Order confirmed',
    `<p style="margin:0 0 12px;line-height:1.7;">Hi ${escapeHtml(input.customerName || 'there')},</p>
     <p style="margin:0 0 16px;line-height:1.7;">We received your order <strong>${escapeHtml(input.orderNumber)}</strong>.</p>
     <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:14px;">
       <thead>
         <tr>
           <th align="left" style="padding:8px 0;border-bottom:1px solid #374151;">Item</th>
           <th align="center" style="padding:8px 0;border-bottom:1px solid #374151;">Qty</th>
           <th align="right" style="padding:8px 0;border-bottom:1px solid #374151;">Amount</th>
         </tr>
       </thead>
       <tbody>${rows}</tbody>
     </table>
     <p style="margin:0 0 16px;font-size:16px;"><strong>Total: ${formatLkr(input.total)}</strong></p>
     ${input.orderUrl ? `<p style="margin:0;"><a href="${escapeHtml(input.orderUrl)}" style="color:#60a5fa;">View your order</a></p>` : ''}`,
  );

  const textLines = [
    `Hi ${input.customerName || 'there'},`,
    '',
    `We received your order ${input.orderNumber}.`,
    '',
    ...input.items.map((i) => `- ${i.name} x${i.quantity}: ${formatLkr(i.price * i.quantity)}`),
    '',
    `Total: ${formatLkr(input.total)}`,
    ...(input.orderUrl ? ['', `View your order: ${input.orderUrl}`] : []),
  ];

  return { subject, html, text: textLines.join('\n') };
}

export function sellerApplicationStatusEmail(input: {
  name: string;
  storeName: string;
  status: 'APPROVED' | 'REJECTED' | 'SUSPENDED' | string;
  reason?: string | null;
  dashboardUrl?: string;
}): { subject: string; html: string; text: string } {
  const statusLabel = input.status.toLowerCase();
  const subject = `Your JAz Store seller application was ${statusLabel}`;
  const reasonBlock =
    input.status === 'REJECTED' && input.reason
      ? `<p style="margin:0 0 12px;line-height:1.7;"><strong>Reason:</strong> ${escapeHtml(input.reason)}</p>`
      : '';

  const nextStep =
    input.status === 'APPROVED'
      ? 'You can now sign in and manage your store from the seller dashboard.'
      : input.status === 'REJECTED'
        ? 'You can update your details and apply again.'
        : 'Please contact support if you need assistance.';

  const html = layout(
    `Seller application ${statusLabel}`,
    `<p style="margin:0 0 12px;line-height:1.7;">Hi ${escapeHtml(input.name || 'there')},</p>
     <p style="margin:0 0 12px;line-height:1.7;">Your seller application for <strong>${escapeHtml(input.storeName)}</strong> was <strong>${escapeHtml(statusLabel)}</strong>.</p>
     ${reasonBlock}
     <p style="margin:0 0 16px;line-height:1.7;">${escapeHtml(nextStep)}</p>
     ${input.dashboardUrl ? `<p style="margin:0;"><a href="${escapeHtml(input.dashboardUrl)}" style="color:#60a5fa;">Open seller dashboard</a></p>` : ''}`,
  );

  const text = [
    `Hi ${input.name || 'there'},`,
    '',
    `Your seller application for ${input.storeName} was ${statusLabel}.`,
    ...(input.status === 'REJECTED' && input.reason ? [`Reason: ${input.reason}`] : []),
    '',
    nextStep,
    ...(input.dashboardUrl ? [input.dashboardUrl] : []),
  ].join('\n');

  return { subject, html, text };
}

export function passwordResetEmail(input: {
  name: string;
  resetUrl: string;
}): { subject: string; html: string; text: string } {
  const subject = 'Reset your JAz Store password';
  const html = layout(
    'Reset your password',
    `<p style="margin:0 0 12px;line-height:1.7;">Hi ${escapeHtml(input.name || 'there')},</p>
     <p style="margin:0 0 16px;line-height:1.7;">We received a request to reset your JAz Store password. Use the link below to set a new password.</p>
     <p style="margin:0 0 16px;"><a href="${escapeHtml(input.resetUrl)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;">Reset password</a></p>
     <p style="margin:0;font-size:13px;color:#9ca3af;line-height:1.7;">If you did not request this, you can ignore this email. This link expires in 30 minutes.</p>`,
  );
  const text = `Hi ${input.name || 'there'},\n\nReset your JAz Store password using this link (expires in 30 minutes):\n${input.resetUrl}\n\nIf you did not request this, you can ignore this email.`;
  return { subject, html, text };
}
