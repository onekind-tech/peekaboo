import { Document } from '@/components/layout/document';
import { GITHUB_URL } from '@/lib/links';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

const title = 'Peekaboo: free, open-source web analytics for Cloudflare';
const description =
  'Privacy-friendly, cookie-free web analytics that you host on your own free Cloudflare account. Unlimited sites, installed with one command.';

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
    <Document>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PRODUCT) }}
      />
      {children}
      {process.env.NODE_ENV === 'production' && (
        <script defer data-site-id="peekaboo.onekind.tech" src="https://peek.onekind.tech/t.js" />
      )}
    </Document>
  );
}
