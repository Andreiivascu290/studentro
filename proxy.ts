import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// ── Rate limiting ────────────────────────────────────────
const store = new Map<string, { count: number; reset: number }>()

function cleanup() {
  const now = Date.now()
  for (const [key, val] of store) {
    if (now > val.reset) store.delete(key)
  }
}

function rateLimit(key: string, max: number, windowMs: number): boolean {
  if (store.size > 10000) cleanup()
  const now = Date.now()
  const entry = store.get(key)
  if (!entry || now > entry.reset) {
    store.set(key, { count: 1, reset: now + windowMs })
    return true
  }
  if (entry.count >= max) return false
  entry.count++
  return true
}

function getIP(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    req.headers.get('x-real-ip') ??
    'unknown'
  )
}

const RULES: { path: RegExp; max: number; windowMs: number }[] = [
  { path: /^\/(auth\/login|auth\/register|auth\/forgot-password)/, max: 5,  windowMs: 15 * 60 * 1000 },
  { path: /.*/, max: 30, windowMs: 60 * 1000 },
]

// ── Proxy (Supabase auth + rate limiting) ────────────────
export async function proxy(request: NextRequest) {
  // Rate limit doar POST-uri
  if (request.method === 'POST') {
    const ip = getIP(request)
    const path = request.nextUrl.pathname
    for (const rule of RULES) {
      if (rule.path.test(path)) {
        if (!rateLimit(`${ip}:${path}`, rule.max, rule.windowMs)) {
          return NextResponse.json(
            { error: 'Prea multe încercări. Încearcă din nou mai târziu.' },
            { status: 429 }
          )
        }
        break
      }
    }
  }

  // Supabase session refresh
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  await supabase.auth.getUser()

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
