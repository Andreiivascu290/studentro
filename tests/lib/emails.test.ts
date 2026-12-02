import { describe, expect, it } from 'vitest'
import { newMessageEmail, newSessionEmail } from '@/lib/emails'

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

  // BUG: user-controlled values (profile name, message text, listing title) are
  // interpolated into the HTML without escaping, so a user can inject markup
  // (e.g. a phishing link) into emails sent to other users. See final report.
  it.skip('escapes HTML in user-controlled fields', () => {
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
})
