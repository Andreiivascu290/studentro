import { describe, expect, it } from 'vitest'
import { escapeHtml, newMessageEmail, newSessionEmail } from '@/lib/emails'

// NEXT_PUBLIC_APP_URL is set to https://app.test in vitest.config.ts

describe('newMessageEmail', () => {
  const base = { senderName: 'Ana Pop', preview: 'Salut!', conversationId: 'conv-1' }

  it('builds the subject without a listing title', () => {
    const { subject } = newMessageEmail(base)
    expect(subject).toBe('Ana Pop ți-a trimis un mesaj')
  })

  it('mentions the listing title in subject and body when present', () => {
    const { subject, html } = newMessageEmail({ ...base, listingTitle: 'Meditații SQL' })
    expect(subject).toBe('Ana Pop ți-a trimis un mesaj despre „Meditații SQL"')
    expect(html).toContain('Referitor la: <strong>Meditații SQL</strong>')
  })

  it('omits the "Referitor la" line when listingTitle is null', () => {
    const { html } = newMessageEmail({ ...base, listingTitle: null })
    expect(html).not.toContain('Referitor la')
  })

  it('links to the conversation on the configured app URL', () => {
    const { html } = newMessageEmail(base)
    expect(html).toContain('href="https://app.test/messages/conv-1"')
    expect(html).toContain('href="https://app.test/terms"')
    expect(html).toContain('href="https://app.test/privacy"')
  })

  it('keeps previews of up to 200 characters intact', () => {
    const preview = 'a'.repeat(200)
    const { html } = newMessageEmail({ ...base, preview })
    expect(html).toContain(`"${preview}"`)
    expect(html).not.toContain(`${preview}...`)
  })

  it('truncates previews longer than 200 characters with "..."', () => {
    const preview = 'b'.repeat(200) + 'TAIL'
    const { html } = newMessageEmail({ ...base, preview })
    expect(html).toContain(`"${'b'.repeat(200)}..."`)
    expect(html).not.toContain('TAIL')
  })

  it('shows the current year in the footer', () => {
    const { html } = newMessageEmail(base)
    expect(html).toContain(`© ${new Date().getFullYear()} StudentRO`)
  })

  // Was it.skip in the tests PR: user-controlled values were interpolated into
  // the HTML without escaping, so a user could inject markup (e.g. a phishing
  // link) into emails sent to other users.
  it('escapes HTML in user-controlled fields', () => {
    const { html } = newMessageEmail({
      senderName: '<a href="https://evil.test">Admin</a>',
      preview: '<img src=x onerror=alert(1)>',
      conversationId: 'conv-1',
      listingTitle: '<b>x</b>',
    })
    expect(html).not.toContain('<a href="https://evil.test">')
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('<b>x</b>')
    expect(html).toContain('&lt;a href=')
  })

  it('escapes a sender name containing a link and a script', () => {
    const { html } = newMessageEmail({
      ...base,
      senderName: '<a href="https://evil.test">Admin</a><script>alert(1)</script>',
    })
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<a href="https://evil.test">')
    expect(html).toContain(
      'Mesaj nou de la &lt;a href=&quot;https://evil.test&quot;&gt;Admin&lt;/a&gt;&lt;script&gt;alert(1)&lt;/script&gt;',
    )
  })

  it("escapes &, quotes and apostrophes so values cannot break out of attributes", () => {
    const { html } = newMessageEmail({
      ...base,
      senderName: `Tom & Jerry's "show"`,
      preview: `" onmouseover='x'`,
    })
    expect(html).toContain('Tom &amp; Jerry&#39;s &quot;show&quot;')
    expect(html).toContain('&quot; onmouseover=&#39;x&#39;')
  })

  it('escapes the conversation id used in the link', () => {
    const { html } = newMessageEmail({ ...base, conversationId: 'x"><script>' })
    expect(html).toContain('href="https://app.test/messages/x&quot;&gt;&lt;script&gt;"')
  })

  it('truncates the raw preview before escaping it', () => {
    const { html } = newMessageEmail({ ...base, preview: '<'.repeat(201) })
    expect(html).toContain(`"${'&lt;'.repeat(200)}..."`)
    expect(html).not.toContain(`${'&lt;'.repeat(201)}`)
  })

  it('keeps the subject as plain text but on a single line', () => {
    const { subject } = newMessageEmail({
      ...base,
      senderName: 'Ana\r\nBcc: victim@example.com',
      listingTitle: 'Titlu\nnou',
    })
    expect(subject).not.toMatch(/[\r\n]/)
    expect(subject).toBe('Ana Bcc: victim@example.com ți-a trimis un mesaj despre „Titlu nou"')
  })

  it('does not HTML-escape the subject (it is plain text)', () => {
    const { subject } = newMessageEmail({ ...base, senderName: 'Tom & Jerry' })
    expect(subject).toBe('Tom & Jerry ți-a trimis un mesaj')
  })
})

describe('newSessionEmail', () => {
  const input = {
    studentName: 'Ion Ionescu',
    listingTitle: 'Analiză matematică',
    // Midday UTC so the calendar day is the same in any European timezone.
    scheduledAt: '2026-03-15T12:00:00.000Z',
    calendarUrl: 'https://app.test/calendar',
  }

  it('builds the subject from student name and listing title', () => {
    const { subject } = newSessionEmail(input)
    expect(subject).toBe('Ion Ionescu a rezervat o sesiune la „Analiză matematică"')
  })

  it('formats the date in Romanian', () => {
    const { html } = newSessionEmail(input)
    expect(html).toContain('duminică')
    expect(html).toContain('15 martie 2026')
  })

  it('links to the given calendar URL', () => {
    const { html } = newSessionEmail(input)
    expect(html).toContain('href="https://app.test/calendar"')
    expect(html).toContain('<strong>Ion Ionescu</strong>')
  })

  it('escapes the student name and listing title in the HTML', () => {
    const { html } = newSessionEmail({
      ...input,
      studentName: '<script>alert(1)</script>',
      listingTitle: '<a href="https://evil.test">Click</a>',
    })
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<a href="https://evil.test">')
    expect(html).toContain('<strong>&lt;script&gt;alert(1)&lt;/script&gt;</strong>')
    expect(html).toContain('&lt;a href=&quot;https://evil.test&quot;&gt;Click&lt;/a&gt;')
  })

  it('keeps the subject on a single line', () => {
    const { subject } = newSessionEmail({ ...input, studentName: 'Ion\r\nIonescu', listingTitle: 'A\nB' })
    expect(subject).toBe('Ion Ionescu a rezervat o sesiune la „A B"')
  })
})

describe('escapeHtml', () => {
  it('escapes &, <, >, " and \'', () => {
    expect(escapeHtml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&#39;')
  })

  it('escapes & first, so existing entities are not left ambiguous', () => {
    expect(escapeHtml('&lt;')).toBe('&amp;lt;')
  })

  it('leaves ordinary text, including diacritics, unchanged', () => {
    expect(escapeHtml('Ștefan și Ioana — „ok”')).toBe('Ștefan și Ioana — „ok”')
  })
})
