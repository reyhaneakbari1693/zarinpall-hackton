import AppSidebar from '../../components/layout/AppSidebar';
import { AuthGuard } from '../../components/auth/AuthGuard';

export default function MerchantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard role="merchant"><div className="min-h-screen flex">
      <AppSidebar role="merchant" />
      <div className="flex-1 lg:pr-72 w-full max-w-[100vw] transition-all duration-300">
        <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
          {children}
        </main>
      </div>
    </div></AuthGuard>
  );
}
