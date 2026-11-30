export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="flex w-full max-w-md justify-center rounded-2xl border border-border bg-bg-card px-5 py-8 shadow-2xl sm:px-8">
        {children}
      </div>
    </div>
  );
}
