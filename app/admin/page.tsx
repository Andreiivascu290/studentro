import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import {
  toggleListingBlocked,
  toggleSuspendUser,
  setVerification,
  resolveReport,
  resolveReportAndBlockListing,
  resolveReportAndSuspend,
} from '@/app/actions/admin'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Admin — StudentRO' }

const TYPE_LABELS: Record<string, string> = {
  material: 'Material', tutoring: 'Meditații', study_group: 'Grup studiu', project: 'Proiect',
}
const TYPE_COLORS: Record<string, string> = {
  material: 'bg-blue-100 text-blue-700', tutoring: 'bg-green-100 text-green-700',
  study_group: 'bg-purple-100 text-purple-700', project: 'bg-orange-100 text-orange-700',
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' })
}

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'reports',   label: 'Rapoarte' },
  { id: 'users',     label: 'Utilizatori' },
  { id: 'listings',  label: 'Anunțuri' },
  { id: 'payments',  label: 'Plăți' },
]

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab = 'dashboard' } = await searchParams
  const admin = createAdminClient()

  const [
    { count: usersCount },
    { count: listingsCount },
    { count: messagesCount },
    { count: pendingReportsCount },
  ] = await Promise.all([
    admin.from('profiles').select('*', { count: 'exact', head: true }),
    admin.from('listings').select('*', { count: 'exact', head: true }).eq('is_active', true).eq('blocked_by_admin', false),
    admin.from('messages').select('*', { count: 'exact', head: true }),
    admin.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
  ])

  const stats = [
    { label: 'Utilizatori', value: usersCount ?? 0, color: 'text-blue-500' },
    { label: 'Anunțuri active', value: listingsCount ?? 0, color: 'text-green-500' },
    { label: 'Mesaje', value: messagesCount ?? 0, color: 'text-purple-500' },
    { label: 'Rapoarte pending', value: pendingReportsCount ?? 0, color: pendingReportsCount ? 'text-red-500' : 'text-slate-400' },
  ]

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">

        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Admin Dashboard</h1>
          <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Panou de administrare StudentRO</p>
        </div>

        {/* Tab navigation */}
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-fit overflow-x-auto">
          {TABS.map(t => (
            <Link
              key={t.id}
              href={`/admin?tab=${t.id}`}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {t.label}
              {t.id === 'reports' && (pendingReportsCount ?? 0) > 0 && (
                <span className="ml-1.5 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {pendingReportsCount}
                </span>
              )}
            </Link>
          ))}
        </div>

        {/* DASHBOARD */}
        {tab === 'dashboard' && <DashboardTab stats={stats} admin={admin} />}

        {/* REPORTS */}
        {tab === 'reports' && <ReportsTab admin={admin} />}

        {/* USERS */}
        {tab === 'users' && <UsersTab admin={admin} />}

        {/* LISTINGS */}
        {tab === 'listings' && <ListingsTab admin={admin} />}

        {/* PAYMENTS */}
        {tab === 'payments' && <PaymentsTab />}

      </main>
    </>
  )
}

/* ── DASHBOARD ────────────────────────────────────────── */
async function DashboardTab({ stats, admin }: { stats: any[]; admin: any }) {
  const [{ data: recentUsers }, { data: recentReports }] = await Promise.all([
    admin.from('profiles').select('id, full_name, created_at').order('created_at', { ascending: false }).limit(5),
    admin.from('reports').select('id, reason, status, created_at, listing_id, reported_user_id').eq('status', 'pending').order('created_at', { ascending: false }).limit(5),
  ])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => (
          <div key={s.label} className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-6 text-center">
            <p className={`text-4xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Utilizatori recenți */}
        <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">Utilizatori recenți</h3>
          <div className="space-y-3">
            {recentUsers?.map((u: any) => (
              <div key={u.id} className="flex items-center justify-between text-sm">
                <Link href={`/profile/${u.id}`} className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-500 transition-colors">
                  {u.full_name}
                </Link>
                <span className="text-slate-400 dark:text-slate-500 text-xs">{fmt(u.created_at)}</span>
              </div>
            ))}
            {!recentUsers?.length && <p className="text-sm text-slate-400">Niciun utilizator.</p>}
          </div>
        </div>

        {/* Rapoarte pending */}
        <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">Rapoarte în așteptare</h3>
          <div className="space-y-3">
            {recentReports?.map((r: any) => (
              <div key={r.id} className="flex items-center justify-between text-sm gap-3">
                <span className="text-slate-600 dark:text-slate-400 truncate">{r.reason}</span>
                <Link href="/admin?tab=reports" className="text-xs text-blue-500 hover:text-blue-400 flex-shrink-0">
                  Vezі →
                </Link>
              </div>
            ))}
            {!recentReports?.length && <p className="text-sm text-slate-400">Niciun raport pending.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── REPORTS ──────────────────────────────────────────── */
async function ReportsTab({ admin }: { admin: any }) {
  const { data: reports } = await admin
    .from('reports')
    .select(`
      id, reason, status, created_at, resolved_at,
      listing_id, reported_user_id,
      reporter:profiles!reporter_id(full_name),
      listing:listings(title),
      reported_user:profiles!reported_user_id(full_name)
    `)
    .order('created_at', { ascending: false })
    .limit(100)

  const pending = reports?.filter((r: any) => r.status === 'pending') ?? []
  const resolved = reports?.filter((r: any) => r.status !== 'pending') ?? []

  return (
    <div className="space-y-6">
      <ReportList title="Pending" reports={pending} showActions />
      <ReportList title="Rezolvate" reports={resolved} showActions={false} />
    </div>
  )
}

function ReportList({ title, reports, showActions }: { title: string; reports: any[]; showActions: boolean }) {
  return (
    <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
        <span className="text-xs text-slate-400">({reports.length})</span>
      </div>
      {reports.length === 0 ? (
        <p className="px-5 py-6 text-sm text-slate-400">Niciun raport.</p>
      ) : (
        <div className="divide-y divide-slate-50 dark:divide-slate-800">
          {reports.map((r: any) => (
            <div key={r.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    r.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                    r.status === 'resolved' ? 'bg-green-100 text-green-700' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {r.status === 'pending' ? 'Pending' : r.status === 'resolved' ? 'Rezolvat' : 'Respins'}
                  </span>
                  <span className="text-xs text-slate-400">{fmt(r.created_at)}</span>
                  {r.reporter?.full_name && (
                    <span className="text-xs text-slate-400">de <span className="font-medium">{r.reporter.full_name}</span></span>
                  )}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 font-medium mb-0.5">{r.reason}</p>
                <p className="text-xs text-slate-400">
                  {r.listing ? (
                    <>Anunț: <Link href={`/listing/${r.listing_id}`} className="text-blue-500 hover:underline">{r.listing.title}</Link></>
                  ) : r.reported_user ? (
                    <>Utilizator: <Link href={`/profile/${r.reported_user_id}`} className="text-blue-500 hover:underline">{r.reported_user.full_name}</Link></>
                  ) : '—'}
                </p>
              </div>
              {showActions && (
                <div className="flex flex-wrap gap-2 flex-shrink-0">
                  <form action={resolveReport.bind(null, r.id, 'dismiss')}>
                    <button type="submit" className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                      Respinge
                    </button>
                  </form>
                  {r.listing_id && (
                    <form action={resolveReportAndBlockListing.bind(null, r.id, r.listing_id)}>
                      <button type="submit" className="text-xs px-3 py-1.5 rounded-lg bg-orange-50 text-orange-600 hover:bg-orange-100 dark:bg-orange-900/20 dark:hover:bg-orange-900/40 transition-colors">
                        Blochează anunț
                      </button>
                    </form>
                  )}
                  {r.reported_user_id && (
                    <form action={resolveReportAndSuspend.bind(null, r.id, r.reported_user_id)}>
                      <button type="submit" className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 transition-colors">
                        Suspendă user
                      </button>
                    </form>
                  )}
                  <form action={resolveReport.bind(null, r.id, 'resolve')}>
                    <button type="submit" className="text-xs px-3 py-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 transition-colors">
                      Marchează rezolvat
                    </button>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── USERS ────────────────────────────────────────────── */
async function UsersTab({ admin }: { admin: any }) {
  const { data: users } = await admin
    .from('profiles')
    .select('id, full_name, created_at, is_suspended, verification_type, verification_status, institutions(name)')
    .order('created_at', { ascending: false })
    .limit(200)

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">
              <th className="text-left px-5 py-3 font-medium">Utilizator</th>
              <th className="text-left px-4 py-3 font-medium">Universitate</th>
              <th className="text-left px-4 py-3 font-medium">Înregistrat</th>
              <th className="text-left px-4 py-3 font-medium">Verificare</th>
              <th className="text-left px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Acțiuni</th>
            </tr>
          </thead>
          <tbody>
            {users?.map((u: any, i: number) => (
              <tr key={u.id} className={`${i < users.length - 1 ? 'border-b border-slate-50 dark:border-slate-800/60' : ''} ${u.is_suspended ? 'opacity-60' : ''}`}>
                <td className="px-5 py-3">
                  <Link href={`/profile/${u.id}`} className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-500 transition-colors">
                    {u.full_name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">{u.institutions?.name ?? '—'}</td>
                <td className="px-4 py-3 text-slate-400 dark:text-slate-500 whitespace-nowrap">{fmt(u.created_at)}</td>
                <td className="px-4 py-3">
                  <form className="flex gap-1">
                    {(['none', 'student', 'alumni'] as const).map(v => (
                      <button
                        key={v}
                        type="submit"
                        formAction={setVerification.bind(null, u.id, v)}
                        className={`text-xs px-2 py-1 rounded-lg transition-colors ${
                          // Highlight what the admin has verified, not the self-declared type.
                          (u.verification_status === 'verified' ? u.verification_type : 'none') === v
                            ? v === 'none' ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold'
                            : v === 'student' ? 'bg-green-100 text-green-700 font-semibold'
                            : 'bg-blue-100 text-blue-700 font-semibold'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {v === 'none' ? 'Neverif.' : v === 'student' ? 'Student' : 'Absolvent'}
                      </button>
                    ))}
                  </form>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${u.is_suspended ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}>
                    {u.is_suspended ? 'Suspendat' : 'Activ'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <form action={toggleSuspendUser.bind(null, u.id, u.is_suspended)}>
                    <button type="submit" className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                      u.is_suspended
                        ? 'bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40'
                        : 'bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40'
                    }`}>
                      {u.is_suspended ? 'Reactivează' : 'Suspendă'}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ── LISTINGS ─────────────────────────────────────────── */
async function ListingsTab({ admin }: { admin: any }) {
  const { data: listings } = await admin
    .from('listings')
    .select('id, title, type, is_active, blocked_by_admin, created_at, price, profiles!author_id(full_name)')
    .order('created_at', { ascending: false })
    .limit(200)

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">
              <th className="text-left px-5 py-3 font-medium">Titlu</th>
              <th className="text-left px-4 py-3 font-medium">Autor</th>
              <th className="text-left px-4 py-3 font-medium">Tip</th>
              <th className="text-left px-4 py-3 font-medium">Preț</th>
              <th className="text-left px-4 py-3 font-medium">Data</th>
              <th className="text-left px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {listings?.map((l: any, i: number) => (
              <tr key={l.id} className={`${i < listings.length - 1 ? 'border-b border-slate-50 dark:border-slate-800/60' : ''} ${!l.is_active || l.blocked_by_admin ? 'opacity-50' : ''}`}>
                <td className="px-5 py-3">
                  <Link href={`/listing/${l.id}`} className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-500 transition-colors line-clamp-1 max-w-[200px] block">
                    {l.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{l.profiles?.full_name ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_COLORS[l.type] ?? 'bg-slate-100 text-slate-600'}`}>
                    {TYPE_LABELS[l.type] ?? l.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{l.price ? `${l.price} RON` : 'Gratuit'}</td>
                <td className="px-4 py-3 text-slate-400 dark:text-slate-500 whitespace-nowrap">{fmt(l.created_at)}</td>
                <td className="px-4 py-3">
                  {l.blocked_by_admin ? (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-100 text-red-600">
                      Blocat de admin
                    </span>
                  ) : (
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${l.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {l.is_active ? 'Activ' : 'Inactiv'}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <form action={toggleListingBlocked.bind(null, l.id, l.blocked_by_admin)}>
                    <button type="submit" className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                      !l.blocked_by_admin
                        ? 'bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40'
                        : 'bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40'
                    }`}>
                      {l.blocked_by_admin ? 'Deblochează' : 'Blochează'}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ── PAYMENTS ─────────────────────────────────────────── */
function PaymentsTab() {
  return (
    <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 shadow-sm p-12 text-center">
      <div className="text-4xl mb-4">💳</div>
      <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">Plăți — În curând</h3>
      <p className="text-sm text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
        Această secțiune va conține gestionarea tranzacțiilor, comisioanelor și plăților între utilizatori.
      </p>
      <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center text-sm text-slate-400">
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-slate-300" /> Tranzacții
        </span>
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-slate-300" /> Comisioane
        </span>
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-slate-300" /> Plăți utilizatori
        </span>
      </div>
    </div>
  )
}
