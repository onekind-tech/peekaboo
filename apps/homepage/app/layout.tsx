import { GITHUB_URL } from '@/lib/links';
import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Instrument_Serif, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains' });
const instrument = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
  variable: '--font-instrument',
});

export const viewport: Viewport = { themeColor: '#06070a' };

const title = 'Peekaboo: self-hosted web analytics, no server to run';
const description =
  'Free, open-source web analytics that runs serverless on your own Cloudflare account. Installed with one command, nothing to maintain, no cookies.';

export const metadata: Metadata = {
  metadataBase: new URL('https://peekaboo.onekind.tech'),
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', url: '/', siteName: 'Peekaboo', title, description },
  twitter: { card: 'summary_large_image' },
};

// Tells search engines what Peekaboo is and that it is free.
const PRODUCT = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Peekaboo',
  description,
  url: 'https://peekaboo.onekind.tech',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Any',
  license: 'https://opensource.org/license/mit',
  sameAs: GITHUB_URL,
  offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
  publisher: { '@type': 'Organization', name: 'onekind', url: 'https://onekind.tech' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark scroll-smooth antialiased ${bricolage.variable} ${jetbrains.variable} ${instrument.variable}`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(PRODUCT) }}
        />
        {children}
        {process.env.NODE_ENV === 'production' && (
          <script defer data-site-id="peekaboo.onekind.tech" src="https://peek.onekind.tech/t.js" />
        )}
      </body>
    </html>
  );
}
