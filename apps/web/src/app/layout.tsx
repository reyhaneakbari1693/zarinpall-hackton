import './globals.css';
import { Sidebar } from '../components/layout/Sidebar';

export const metadata = {
  title: 'پلتفرم هوش تجاری زرین‌پال | Zarinpal Merchant Intelligence',
  description: 'پلتفرم هوشمند تصمیم‌گیری و ارتقای نرخ تبدیل پذیرندگان زرین‌پال به زبان فارسی',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="bg-slate-950 text-slate-100 min-h-screen flex">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8">
          {children}
        </main>
      </body>
    </html>
  );
}
