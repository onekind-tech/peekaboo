import type { Metadata } from 'next';
import { Bricolage_Grotesque, Hanken_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from './providers';

const hanken = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-hanken' });
const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--font-bricolage',
});

export const metadata: Metadata = { title: 'Peekaboo', robots: { index: false } };

// Runs before the first paint, so a dark screen never flashes white.
const THEME_SCRIPT = `document.documentElement.classList.toggle('dark',
  (localStorage.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches && 'dark')) === 'dark')`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`antialiased ${hanken.variable} ${bricolage.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
