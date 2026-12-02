This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Teste

Proiectul folosește pnpm. Testele rulează cu [Vitest](https://vitest.dev) și nu au nevoie de chei Supabase sau Resend: clientul Supabase, Resend și `next/*` sunt mock-uite, iar apelurile de rețea sunt blocate.

```bash
pnpm install       # instalare dependențe
pnpm test          # rulează toate testele o dată
pnpm test:watch    # rulează testele în mod watch
pnpm lint          # ESLint
pnpm typecheck     # TypeScript (tsc --noEmit)
```

Testele sunt în `tests/`: `tests/actions` (server actions), `tests/lib` (helpere), `tests/proxy.test.ts` (rate limiting și sesiune). Mock-ul Supabase e în `tests/helpers/supabase.ts`. CI-ul (`.github/workflows/ci.yml`) rulează lint, typecheck și testele la fiecare push și pull request.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
