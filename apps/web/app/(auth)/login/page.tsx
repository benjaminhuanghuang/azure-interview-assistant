// Sign-in page. Google/GitHub own the actual credential UI — this page's
// job is just to kick off the redirect via a Server Action, so no client
// JS is needed for the buttons themselves.
import { Suspense } from "react";
import { signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles } from "lucide-react";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Sparkles className="size-5" />
          </div>
          <CardTitle>Sign in to Interview Assistant</CardTitle>
          <CardDescription>
            Practice interviews and review AI-scored feedback.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Suspense fallback={<Skeleton className="h-18 w-full" />}>
            <ProviderButtons searchParams={searchParams} />
          </Suspense>
          <p className="text-muted-foreground text-center text-xs text-balance">
            By continuing you agree to sign in via your chosen provider.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

// `searchParams` is only resolved in here so the Suspense boundary above
// can stream a fallback instead of blocking the whole route on it
// (required under Cache Components, see next.config.ts).
async function ProviderButtons({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  const redirectTo = callbackUrl ?? "/dashboard";

  return (
    <div className="flex flex-col gap-2">
      <form
        action={async () => {
          "use server";
          await signIn("google", { redirectTo });
        }}
      >
        <Button className="w-full" size="lg" variant="outline" type="submit">
          Continue with Google
        </Button>
      </form>
      <form
        action={async () => {
          "use server";
          await signIn("github", { redirectTo });
        }}
      >
        <Button className="w-full" size="lg" variant="outline" type="submit">
          Continue with GitHub
        </Button>
      </form>
    </div>
  );
}
