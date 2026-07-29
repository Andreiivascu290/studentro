import { type NextRequest, NextResponse } from 'next/server'

// In-memory store — se resetează la cold start, suficient pentru MVP
const store = new Map<string, { count: number; reset: number }>()

// Curăță intrările expirate periodic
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
  // Auth: 5 încercări / 15 minute per IP
  { path: /^\/(auth\/login|auth\/register|auth\/forgot-password)/, max: 5,  windowMs: 15 * 60 * 1000 },
  // Rapoarte: 3 rapoarte / 5 minute per IP (anti-spam)
  { path: /^\/listing\/|^\/profile\/[^/]+$/, max: 3, windowMs: 5 * 60 * 1000 },
  // General POST: 30 / minut per IP
  { path: /.*/, max: 30, windowMs: 60 * 1000 },
]

export function middleware(req: NextRequest) {
  // Aplică rate limiting doar pe POST (server actions, formulare)
  if (req.method !== 'POST') return NextResponse.next()

  const ip = getIP(req)
  const path = req.nextUrl.pathname

  for (const rule of RULES) {
    if (rule.path.test(path)) {
      const allowed = rateLimit(`${ip}:${path}`, rule.max, rule.windowMs)
      if (!allowed) {
        return NextResponse.json(
          { error: 'Prea multe încercări. Încearcă din nou mai târziu.' },
          { status: 429 }
        )
      }
      break
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
}
