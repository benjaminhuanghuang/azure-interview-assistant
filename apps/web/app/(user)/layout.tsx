// Shared chrome for every authenticated, non-admin page (dashboard,
// interview, playback). Route group only — doesn't affect the URL.
// proxy.ts already guarantees a session exists for every route this
// layout wraps; <UserMenu> reads it again only to display the user's name.
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "@/components/user-menu";
import { Sparkles } from "lucide-react";

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <Sparkles className="size-4" />
            Interview Assistant
          </Link>
          <nav className="flex items-center gap-1">
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/interview">New Interview</Link>
            </Button>
            <Suspense fallback={<Skeleton className="ml-2 size-7 rounded-full" />}>
              <UserMenu />
            </Suspense>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
