import { Bricolage_Grotesque, Hanken_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';

const hanken = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-hanken' });
const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--font-bricolage',
});

// Runs before the first paint, so a dark screen never flashes white.
const THEME_SCRIPT = `document.documentElement.classList.toggle('dark',
  (localStorage.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches && 'dark')) === 'dark')`;

// The page shell shared by the dashboard and the homepage.
export function Document({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`antialiased ${hanken.variable} ${bricolage.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
