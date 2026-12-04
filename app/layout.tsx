import type { Metadata } from 'next';
import { Montserrat, Space_Mono } from 'next/font/google';
import { connection } from 'next/server';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './globals.css';
import AuthGate from './components/AuthGate';
import { SessionProvider } from '@/lib/useSession';

export const metadata: Metadata = {
  title: 'gbSTEM Curriculum',
  description: 'gbSTEM Curriculum Management and Lesson Hub',
};

// Downloaded at build time and served by us, so readers never contact Google. Only weight 400:
// browsers synthesize bold from it, which is how the site has always looked.
const montserrat = Montserrat({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-next-montserrat',
});
const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-next-space-mono',
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Render every page per request: the Content-Security-Policy nonce is new each time, so a
  // prerendered page's scripts would all be blocked (proxy.ts, lib/security-headers.ts).
  await connection();
  return (
    <html lang="en" className={`h-full ${montserrat.variable} ${spaceMono.variable}`}>
      <body className="flex min-h-full flex-col">
        <SessionProvider>
          <AuthGate>{children}</AuthGate>
        </SessionProvider>
      </body>
    </html>
  );
}
