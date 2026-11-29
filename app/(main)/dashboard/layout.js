import { Suspense } from "react";

export default function Layout({ children }) {
  return (
    <Suspense fallback={<p role="status" className="rounded-2xl border bg-card p-6 text-muted-foreground">Loading Industry Insights…</p>}>
      {children}
    </Suspense>
  );
}
