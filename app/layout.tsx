import Footer from "@/components/Footer";
import { ThemeProvider } from "@/components/ThemeProvider";
import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}
import { Geist, Geist_Mono, Sora } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://studentro.ro'

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: 'StudentRO — Platformă de meditații și materiale pentru studenți',
    template: '%s | StudentRO',
  },
  description: 'Găsește meditatori, materiale de studiu, grupuri și proiecte. Platforma dedicată studenților din România.',
  keywords: ['meditații', 'studenți', 'materiale studiu', 'tutoring', 'România', 'universitate'],
  authors: [{ name: 'StudentRO' }],
  openGraph: {
    type: 'website',
    locale: 'ro_RO',
    url: BASE_URL,
    siteName: 'StudentRO',
    title: 'StudentRO — Platformă de meditații și materiale pentru studenți',
    description: 'Găsește meditatori, materiale de studiu, grupuri și proiecte. Platforma dedicată studenților din România.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'StudentRO',
    description: 'Platforma dedicată studenților din România.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ro"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${sora.variable} antialiased scroll-smooth`}
    >
      <body className="bg-gradient-to-br from-white via-blue-50/40 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900 transition-colors duration-200">
        <ThemeProvider>
          <div className="min-h-screen overflow-x-hidden flex flex-col">
            <div className="flex-1">
              {children}
            </div>
            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
