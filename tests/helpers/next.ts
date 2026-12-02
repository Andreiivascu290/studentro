/**
 * Stand-in for the error thrown by `redirect()` from `next/navigation`.
 * Like the real one, it interrupts the server action, so tests assert on
 * `rejects.toMatchObject({ url: '/target' })`.
 */
export class RedirectError extends Error {
  constructor(public url: string) {
    super(`NEXT_REDIRECT:${url}`)
    this.name = 'RedirectError'
  }
}
