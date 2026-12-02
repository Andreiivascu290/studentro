import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { notifyNewMessage } from '@/app/actions/notify'
import { resend } from '@/lib/resend'
import { adminDb, eqValue, serverDb } from '../helpers/supabase'

const SENDER = { id: 'user-sender', email: 'sender@example.com' }
const RECIPIENT = { id: 'user-recipient', email: 'recipient@example.com' }
const NOW = new Date('2027-03-01T12:00:00.000Z')
const MIN = 60 * 1000

const send = vi.mocked(resend.emails.send)

function seed({ lastNotifiedAt = null as string | null } = {}) {
  serverDb.setUser(SENDER)
  adminDb.setAuthUsers([SENDER, RECIPIENT])
  adminDb.on('conversation_participants', 'select', {
    data: [
      { user_id: SENDER.id, last_notified_at: null },
      { user_id: RECIPIENT.id, last_notified_at: lastNotifiedAt },
    ],
  })
  adminDb.on('profiles', 'select', { data: { full_name: 'Ana Pop' } })
  adminDb.on('conversations', 'select', { data: { listing_id: 'listing-1', listings: { title: 'Notițe Fizică' } } })
  adminDb.on('messages', 'select', { data: { content: 'Mai e disponibil?' } })
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('notifyNewMessage', () => {
  it('does nothing when logged out', async () => {
    await notifyNewMessage('conv-1')
    expect(adminDb.calls).toHaveLength(0)
    expect(send).not.toHaveBeenCalled()
  })

  it('emails the other participant about the latest message', async () => {
    seed()

    await notifyNewMessage('conv-1')

    expect(send).toHaveBeenCalledTimes(1)
    const [email] = send.mock.calls[0]
    expect(email.to).toBe(RECIPIENT.email)
    expect(email.subject).toBe('Ana Pop ți-a trimis un mesaj despre „Notițe Fizică"')
    expect(email.html).toContain('Mai e disponibil?')
    expect(email.html).toContain('https://app.test/messages/conv-1')
  })

  it('looks up the sender name and only the sender\'s messages', async () => {
    seed()

    await notifyNewMessage('conv-1')

    expect(eqValue(adminDb.callsTo('profiles', 'select')[0], 'id')).toBe(SENDER.id)
    const [lastMsg] = adminDb.callsTo('messages', 'select')
    expect(eqValue(lastMsg, 'conversation_id')).toBe('conv-1')
    expect(eqValue(lastMsg, 'sender_id')).toBe(SENDER.id)
  })

  it('records last_notified_at for the recipient after sending', async () => {
    seed()

    await notifyNewMessage('conv-1')

    const [update] = adminDb.callsTo('conversation_participants', 'update')
    expect(update.payload).toEqual({ last_notified_at: NOW.toISOString() })
    expect(eqValue(update, 'conversation_id')).toBe('conv-1')
    expect(eqValue(update, 'user_id')).toBe(RECIPIENT.id)
  })

  it('does not email again within the 30-minute cooldown', async () => {
    seed({ lastNotifiedAt: new Date(NOW.getTime() - 29 * MIN).toISOString() })

    await notifyNewMessage('conv-1')

    expect(send).not.toHaveBeenCalled()
    expect(adminDb.callsTo('conversation_participants', 'update')).toHaveLength(0)
  })

  it('emails again once the 30-minute cooldown has passed', async () => {
    seed({ lastNotifiedAt: new Date(NOW.getTime() - 30 * MIN).toISOString() })

    await notifyNewMessage('conv-1')

    expect(send).toHaveBeenCalledTimes(1)
  })

  it('does nothing when there is no other participant', async () => {
    serverDb.setUser(SENDER)
    adminDb.on('conversation_participants', 'select', { data: [{ user_id: SENDER.id, last_notified_at: null }] })

    await notifyNewMessage('conv-1')

    expect(send).not.toHaveBeenCalled()
    expect(adminDb.getUserByIdCalls).toHaveLength(0)
  })

  it('does nothing when the recipient has no email address', async () => {
    seed()
    adminDb.setAuthUsers([SENDER, { id: RECIPIENT.id }])

    await notifyNewMessage('conv-1')

    expect(send).not.toHaveBeenCalled()
  })

  it('falls back to "Cineva" and no listing when data is missing', async () => {
    serverDb.setUser(SENDER)
    adminDb.setAuthUsers([RECIPIENT])
    adminDb.on('conversation_participants', 'select', {
      data: [{ user_id: RECIPIENT.id, last_notified_at: null }],
    })

    await notifyNewMessage('conv-1')

    expect(send.mock.calls[0][0].subject).toBe('Cineva ți-a trimis un mesaj')
  })

  it('swallows email errors and does not start the cooldown', async () => {
    seed()
    send.mockRejectedValueOnce(new Error('Resend down'))
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(notifyNewMessage('conv-1')).resolves.toBeUndefined()

    expect(consoleError).toHaveBeenCalledWith('[notify message]', expect.any(Error))
    expect(adminDb.callsTo('conversation_participants', 'update')).toHaveLength(0)
  })
})
