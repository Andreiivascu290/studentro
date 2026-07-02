function makeQuery(rows: unknown[] = []) {
  const q: Record<string, unknown> = {}
  const methods = ['select', 'eq', 'neq', 'in', 'or', 'not', 'order', 'limit', 'range', 'filter', 'update', 'insert', 'upsert', 'delete', 'match']
  methods.forEach(m => { q[m] = () => q })
  q['single'] = () => ({ data: rows[0] ?? null, error: null })
  q['maybeSingle'] = () => ({ data: rows[0] ?? null, error: null })
  q['then'] = (resolve: (v: unknown) => unknown) => Promise.resolve(resolve({ data: rows, error: null }))
  return q
}

function makeChannel() {
  const ch: Record<string, unknown> = {}
  ch['on'] = () => ch
  ch['subscribe'] = () => ({ unsubscribe: () => {} })
  return ch
}

export function createClient() {
  return {
    from: (_table: string) => makeQuery(),
    channel: (_name: string) => makeChannel(),
    removeChannel: (_ch: unknown) => {},
    rpc: (_fn: string, _args?: unknown) => makeQuery(),
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: (_cb: unknown) => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signInWithPassword: async () => ({ data: {}, error: null }),
      signUp: async () => ({ data: {}, error: null }),
      resend: async () => ({ data: {}, error: null }),
      verifyOtp: async () => ({ data: {}, error: null }),
    },
    storage: {
      from: (_bucket: string) => ({
        upload: async () => ({ data: {}, error: null }),
        getPublicUrl: (_path: string) => ({ data: { publicUrl: '' } }),
      }),
    },
  }
}
