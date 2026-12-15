// Shareable, public, read-only report page, accessed via an expiring token.
// No nav/auth chrome here on purpose: anyone with the link can open it.
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles } from "lucide-react";

const scores = [
  { label: "Communication", value: 82 },
  { label: "Technical depth", value: 74 },
  { label: "Structure", value: 88 },
];

export default function ReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-10 h-96 w-full max-w-2xl" />}>
      <ReportContent params={params} />
    </Suspense>
  );
}

// `params` is only resolved in here so the Suspense boundary above can
// stream a fallback instead of blocking the whole route on it (required
// under Cache Components, see next.config.ts).
async function ReportContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const overall = Math.round(
    scores.reduce((sum, s) => sum + s.value, 0) / scores.length,
  );

  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col gap-6 p-4 py-10">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Sparkles className="size-4" />
        Interview Assistant · Shared report
      </div>

      <Card>
        <CardHeader className="items-center text-center">
          <CardTitle className="text-sm font-normal text-muted-foreground">
            Overall score
          </CardTitle>
          <div className="text-5xl font-semibold">{overall}</div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {scores.map((score) => (
            <div key={score.label} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm">
                <span>{score.label}</span>
                <Badge variant="secondary">{score.value}</Badge>
              </div>
              <Progress value={score.value} />
            </div>
          ))}
        </CardContent>
      </Card>

      <p className="text-muted-foreground text-center text-xs">
        Report token {token} · read-only, link expires after 30 days
      </p>
    </div>
  );
}
