'use server'

import { newMessageEmail } from '@/lib/emails'
import { FROM, resend } from '@/lib/resend'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export async function notifyNewMessage(conversationId: string) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const admin = createAdminClient()

    // Găsește celălalt participant + verifică dacă e activ (last_read_at < 2 min)
    const { data: participants } = await admin
      .from('conversation_participants')
      .select('user_id, last_read_at, last_notified_at')
      .eq('conversation_id', conversationId)

    const recipient = participants?.find(p => p.user_id !== user.id)
    if (!recipient) return

    // Nu trimite dacă recipientul e activ în conversație (citit în ultimele 2 minute)
    if (recipient.last_read_at) {
      const lastRead = new Date(recipient.last_read_at).getTime()
      if (Date.now() - lastRead < 2 * 60 * 1000) return
    }

    // Nu trimite dacă am notificat deja în ultimele 30 de minute
    if (recipient.last_notified_at) {
      const lastNotified = new Date(recipient.last_notified_at).getTime()
      if (Date.now() - lastNotified < 30 * 60 * 1000) return
    }

    // Obține emailul recipientului din auth.users
    const { data: { user: recipientUser } } = await admin.auth.admin.getUserById(recipient.user_id)
    if (!recipientUser?.email) return

    // Obține numele senderului și titlul anunțului
    const [{ data: senderProfile }, { data: conversation }] = await Promise.all([
      admin.from('profiles').select('full_name').eq('id', user.id).single(),
      admin.from('conversations').select('listing_id, listings(title)').eq('id', conversationId).single(),
    ])

    // Ultimul mesaj trimis
    const { data: lastMsg } = await admin
      .from('messages')
      .select('content')
      .eq('conversation_id', conversationId)
      .eq('sender_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    const listingTitle = (conversation as any)?.listings?.title ?? null
    const { subject, html } = newMessageEmail({
      senderName: senderProfile?.full_name ?? 'Cineva',
      preview: lastMsg?.content ?? '',
      conversationId,
      listingTitle,
    })

    await resend.emails.send({
      from: FROM,
      to: recipientUser.email,
      subject,
      html,
    })

    // Marchează momentul notificării pentru cooldown 30 min
    await admin
      .from('conversation_participants')
      .update({ last_notified_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .eq('user_id', recipient.user_id)
  } catch (err) {
    // Nu blocăm UI-ul dacă emailul eșuează
    console.error('[notify message]', err)
  }
}
