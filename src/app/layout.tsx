import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import { FloatingAIAssistant } from '../components/ai/FloatingAIAssistant';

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
      <body 
        className="font-vazirmatn antialiased text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 min-h-screen"
        suppressHydrationWarning
      >
        <Providers>
          {children}
          <FloatingAIAssistant />
        </Providers>
      </body>
    </html>
  );
}
