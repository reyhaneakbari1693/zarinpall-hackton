import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import Navbar from '../components/layout/Navbar';

export const metadata: Metadata = {
  title: 'Zarinpal Merchant Intelligence',
  description: 'AI-powered intelligence platform for Zarinpal merchants',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body>
        <Providers>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
              {children}
            </main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
