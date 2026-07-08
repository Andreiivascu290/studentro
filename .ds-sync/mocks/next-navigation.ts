export function useRouter() {
  return { push: (_url: string) => {}, replace: (_url: string) => {}, refresh: () => {}, back: () => {} }
}
export function useSearchParams() {
  return { get: (_key: string) => null as string | null, has: (_key: string) => false, toString: () => '' }
}
export function usePathname() { return '/' }
export function redirect(_url: string): never { throw new Error('redirect') }
export function notFound(): never { throw new Error('notFound') }
