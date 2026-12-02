/**
 * In-memory fake of the Supabase client, used to replace `@/lib/supabase/server`
 * and `@/lib/supabase/admin` in tests (see tests/setup.ts).
 *
 * It records every query (table, operation, payload, filters) and answers it with
 * a result configured per test via `db.on(...)` / `db.onRpc(...)`. Nothing here
 * talks to the network.
 */

export type DbError = { message: string; code?: string }

export type QueryResult = {
  data?: unknown
  error?: DbError | null
  count?: number | null
}

export type Op = 'select' | 'insert' | 'update' | 'upsert' | 'delete'

export type Filter = { fn: string; args: unknown[] }

export type QueryCall = {
  table: string
  op: Op
  payload?: unknown
  columns?: string
  selectOptions?: unknown
  filters: Filter[]
  single: boolean
  maybeSingle: boolean
}

export type RpcCall = { fn: string; args: unknown }

export type FakeUser = { id: string; email?: string }

type Responder = QueryResult | ((call: QueryCall) => QueryResult)

type Handler = {
  table: string
  op: Op
  match?: (call: QueryCall) => boolean
  respond: Responder
}

const FILTER_METHODS = [
  'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'is', 'like', 'ilike',
  'or', 'not', 'match', 'contains', 'filter', 'order', 'limit', 'range',
] as const

type FilterMethod = (typeof FILTER_METHODS)[number]

export type QueryBuilder = PromiseLike<QueryResult> & {
  [K in FilterMethod]: (...args: unknown[]) => QueryBuilder
} & {
  select: (columns?: string, options?: unknown) => QueryBuilder
  insert: (payload: unknown, options?: unknown) => QueryBuilder
  update: (payload: unknown, options?: unknown) => QueryBuilder
  upsert: (payload: unknown, options?: unknown) => QueryBuilder
  delete: (options?: unknown) => QueryBuilder
  single: () => QueryBuilder
  maybeSingle: () => QueryBuilder
}

/** Returns the value of the first `.eq(column, value)` filter of a call. */
export function eqValue(call: QueryCall, column: string): unknown {
  return call.filters.find(f => f.fn === 'eq' && f.args[0] === column)?.args[1]
}

export function createFakeSupabase() {
  let handlers: Handler[] = []
  let rpcHandlers = new Map<string, QueryResult>()
  let currentUser: FakeUser | null = null
  let authUsers = new Map<string, FakeUser>()

  const calls: QueryCall[] = []
  const rpcCalls: RpcCall[] = []
  const signOutCalls: number[] = []
  const getUserByIdCalls: string[] = []

  function resolve(call: QueryCall): QueryResult {
    // Last registered matching handler wins, so a test can override a default.
    for (let i = handlers.length - 1; i >= 0; i--) {
      const h = handlers[i]
      if (h.table !== call.table || h.op !== call.op) continue
      if (h.match && !h.match(call)) continue
      const result = typeof h.respond === 'function' ? h.respond(call) : h.respond
      return { data: null, error: null, ...result }
    }
    return { data: null, error: null }
  }

  function from(table: string): QueryBuilder {
    const call: QueryCall = { table, op: 'select', filters: [], single: false, maybeSingle: false }
    let mutation = false

    const builder = {} as QueryBuilder

    const setOp = (op: Op) => (payload?: unknown) => {
      call.op = op
      mutation = true
      if (op !== 'delete') call.payload = payload
      return builder
    }

    builder.insert = setOp('insert')
    builder.update = setOp('update')
    builder.upsert = setOp('upsert')
    builder.delete = () => setOp('delete')()
    builder.select = (columns?: string, options?: unknown) => {
      if (!mutation) call.op = 'select'
      call.columns = columns
      call.selectOptions = options
      return builder
    }
    for (const fn of FILTER_METHODS) {
      builder[fn] = (...args: unknown[]) => {
        call.filters.push({ fn, args })
        return builder
      }
    }
    builder.single = () => {
      call.single = true
      return builder
    }
    builder.maybeSingle = () => {
      call.maybeSingle = true
      return builder
    }
    builder.then = (onFulfilled, onRejected) => {
      calls.push(call)
      return Promise.resolve(resolve(call)).then(onFulfilled, onRejected)
    }
    return builder
  }

  const client = {
    from,
    rpc(fn: string, args?: unknown) {
      rpcCalls.push({ fn, args })
      return Promise.resolve({ data: null, error: null, ...rpcHandlers.get(fn) })
    },
    auth: {
      async getUser() {
        return { data: { user: currentUser }, error: null }
      },
      async signOut() {
        signOutCalls.push(Date.now())
        return { error: null }
      },
      admin: {
        async getUserById(id: string) {
          getUserByIdCalls.push(id)
          return { data: { user: authUsers.get(id) ?? null }, error: null }
        },
      },
    },
  }

  return {
    client,
    calls,
    rpcCalls,
    signOutCalls,
    getUserByIdCalls,

    /** Sets the user returned by `auth.getUser()` (null = logged out). */
    setUser(user: FakeUser | null) {
      currentUser = user
    },
    /** Registers users visible to `auth.admin.getUserById()`. */
    setAuthUsers(users: FakeUser[]) {
      authUsers = new Map(users.map(u => [u.id, u]))
    },
    on(table: string, op: Op, respond: Responder, match?: (call: QueryCall) => boolean) {
      handlers.push({ table, op, respond, match })
    },
    onRpc(fn: string, result: QueryResult) {
      rpcHandlers.set(fn, result)
    },
    /** All recorded calls for a table, optionally filtered by operation. */
    callsTo(table: string, op?: Op) {
      return calls.filter(c => c.table === table && (!op || c.op === op))
    },
    reset() {
      handlers = []
      rpcHandlers = new Map()
      currentUser = null
      authUsers = new Map()
      calls.length = 0
      rpcCalls.length = 0
      signOutCalls.length = 0
      getUserByIdCalls.length = 0
    },
  }
}

export type FakeSupabase = ReturnType<typeof createFakeSupabase>

/** Client returned by the mocked `@/lib/supabase/server` (user-scoped, RLS). */
export const serverDb = createFakeSupabase()

/** Client returned by the mocked `@/lib/supabase/admin` (service role). */
export const adminDb = createFakeSupabase()
