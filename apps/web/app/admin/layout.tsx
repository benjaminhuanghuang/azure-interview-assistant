// Chrome for the admin area, kept visually distinct from the normal-user
// layout (app/(user)/layout.tsx) so it's obvious which area you're in.
// Access control (only "admin"-role users may reach this) lives in
// proxy.ts, not here — see docs/auth.md.
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b bg-foreground text-background">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-4" />
            Interview Assistant
            <Badge variant="secondary" className="ml-1">
              Admin
            </Badge>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-background hover:text-background/80 hover:bg-background/10">
            <Link href="/dashboard">
              <ArrowLeft className="size-4" />
              Back to app
            </Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
