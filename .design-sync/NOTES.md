# StudentRO Design Sync — Notes

## Repo context
StudentRO is a Next.js 16 app (not a published npm package). Shape: package,
synth-entry mode using components/index.ts barrel as `--entry`.

## Build command
```
node .ds-sync/package-build.mjs --config .design-sync/config.json --node-modules ./node_modules --entry ./components/index.ts --out ./ds-bundle
```

## Mocks (in .ds-sync/mocks/)
These mock files redirect problematic imports via tsconfig.ds.json paths:
- `next/link` → `next-link.tsx` (renders plain `<a>`)
- `next/navigation` → `next-navigation.ts` (no-op useRouter, useSearchParams)
- `@/app/actions/favorites` → `actions-favorites.ts` (no-op)
- `@/app/actions/timeslots` → `actions-timeslots.ts` (no-op)
- `@/app/actions/auth` → `actions-auth.ts` (no-op)
- `@/lib/supabase/client` → `supabase-client.ts` (mock client returning empty data)

## Known render warns
- **NotificationBell**: renders thin (loading spinner state visible at screenshot time).
  Cause: component starts with `loading: true`, calls async Supabase mock on mount.
  Playwright captures state before async resolves.
  Fix: authored `.design-sync/previews/NotificationBell.tsx` with pre-loaded data.

## Re-sync risks
- Mock files (.ds-sync/mocks/*.ts) are gitignored — recreate on fresh clone from these notes
- Tailwind CSS must be re-compiled after adding new utility classes: `npx @tailwindcss/cli -i ./app/globals.css -o ./.ds-sync/tailwind-out.css`
- playwright@1.60.0 matches chromium-1223 in AppData/ms-playwright — verify on fresh clone
- No `dist/` — build always runs in synth-entry mode from `components/`
- componentSrcMap lists all components explicitly (needed because no .d.ts types exist)
- Components use Romanian text — previews should use realistic Romanian content
