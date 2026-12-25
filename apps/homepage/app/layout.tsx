import { Document } from '@/components/layout/document';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Peekaboo: free, open-source web analytics on your own Cloudflare account',
  description:
    'See your visitors, pages and sources in one quick look. No cookies, as many sites as you like, installed with one command.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <Document>
      {children}
      {process.env.NODE_ENV === 'production' && (
        <script
          defer
          data-site-id="peekaboo.onekind.tech"
          src="https://peek.onekind.tech/t.js"
        />
      )}
    </Document>
  );
}
