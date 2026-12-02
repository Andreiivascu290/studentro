const BASE = process.env.NEXT_PUBLIC_APP_URL ?? 'https://studentro.netlify.app'

/** Escapes a value for use in HTML text or a double/single-quoted attribute. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Email subjects are plain text; line breaks are collapsed to one space. */
function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ')
}

const baseStyle = `
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: #f8fafc;
  margin: 0; padding: 0;
`

function wrapper(content: string) {
  return `<!DOCTYPE html><html><body style="${baseStyle}">
  <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
    <div style="background:#2563eb;padding:24px 32px;">
      <span style="font-size:20px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">Student</span><span style="font-size:20px;font-weight:900;color:#bfdbfe;letter-spacing:-0.5px;">RO</span>
    </div>
    <div style="padding:32px;">
      ${content}
    </div>
    <div style="padding:16px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
      <p style="font-size:11px;color:#94a3b8;margin:0;">
        © ${new Date().getFullYear()} StudentRO ·
        <a href="${BASE}/terms" style="color:#94a3b8;">Termeni</a> ·
        <a href="${BASE}/privacy" style="color:#94a3b8;">Confidențialitate</a>
      </p>
    </div>
  </div>
</body></html>`
}

export function newMessageEmail({
  senderName,
  preview,
  conversationId,
  listingTitle,
}: {
  senderName: string
  preview: string
  conversationId: string
  listingTitle?: string | null
}) {
  const subject = oneLine(`${senderName} ți-a trimis un mesaj${listingTitle ? ` despre „${listingTitle}"` : ''}`)

  // Truncate the raw text first, then escape, so an entity is never cut in half.
  const shortPreview = preview.length > 200 ? preview.slice(0, 200) + '...' : preview

  const html = wrapper(`
    <h2 style="font-size:18px;font-weight:700;color:#1e293b;margin:0 0 8px;">Mesaj nou de la ${escapeHtml(senderName)}</h2>
    ${listingTitle ? `<p style="font-size:13px;color:#64748b;margin:0 0 16px;">Referitor la: <strong>${escapeHtml(listingTitle)}</strong></p>` : ''}
    <div style="background:#f1f5f9;border-left:3px solid #3b82f6;border-radius:0 8px 8px 0;padding:12px 16px;margin:16px 0;">
      <p style="font-size:14px;color:#334155;margin:0;font-style:italic;">"${escapeHtml(shortPreview)}"</p>
    </div>
    <a href="${BASE}/messages/${escapeHtml(conversationId)}"
       style="display:inline-block;background:#3b82f6;color:#fff;font-size:14px;font-weight:600;padding:12px 24px;border-radius:10px;text-decoration:none;margin-top:8px;">
      Răspunde mesajului →
    </a>
    <p style="font-size:12px;color:#94a3b8;margin-top:20px;">
      Primești acest email deoarece ai un cont activ pe StudentRO.
    </p>
  `)

  return { subject, html }
}

export function newSessionEmail({
  studentName,
  listingTitle,
  scheduledAt,
  calendarUrl,
}: {
  studentName: string
  listingTitle: string
  scheduledAt: string
  calendarUrl: string
}) {
  const date = new Date(scheduledAt).toLocaleDateString('ro-RO', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })

  const subject = oneLine(`${studentName} a rezervat o sesiune la „${listingTitle}"`)

  const html = wrapper(`
    <h2 style="font-size:18px;font-weight:700;color:#1e293b;margin:0 0 8px;">Rezervare nouă!</h2>
    <p style="font-size:14px;color:#475569;margin:0 0 20px;">
      <strong>${escapeHtml(studentName)}</strong> a rezervat o sesiune la anunțul tău <strong>„${escapeHtml(listingTitle)}"</strong>.
    </p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px 20px;margin-bottom:20px;">
      <p style="font-size:13px;color:#166534;margin:0 0 4px;font-weight:600;">📅 Data și ora</p>
      <p style="font-size:15px;color:#15803d;margin:0;font-weight:700;">${date}</p>
    </div>
    <a href="${escapeHtml(calendarUrl)}"
       style="display:inline-block;background:#3b82f6;color:#fff;font-size:14px;font-weight:600;padding:12px 24px;border-radius:10px;text-decoration:none;">
      Vezi în calendar →
    </a>
    <p style="font-size:12px;color:#94a3b8;margin-top:20px;">
      Primești acest email deoarece ai un anunț activ pe StudentRO.
    </p>
  `)

  return { subject, html }
}
