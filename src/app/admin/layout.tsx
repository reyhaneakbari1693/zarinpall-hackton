import AppSidebar from '../../components/layout/AppSidebar';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex bg-slate-100 dark:bg-slate-950">
      <AppSidebar role="admin" />
      <div className="flex-1 lg:pr-72 w-full max-w-[100vw] transition-all duration-300">
        <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
