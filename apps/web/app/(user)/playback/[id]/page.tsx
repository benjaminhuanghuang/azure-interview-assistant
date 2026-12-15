// Per-question playback: audio and transcript highlighted in sync, with
// AI commentary alongside.
// Mock transcript/scores below stand in for a future
// `GET /interviews/{id}` call once the scoring pipeline writes real data.
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Play } from "lucide-react";

const transcript = [
  { time: "0:00", text: "So the incident started when our checkout service began throwing 500s.", active: false },
  { time: "0:06", text: "I first checked the dashboards to confirm it wasn't a deploy that just went out.", active: true },
  { time: "0:13", text: "Once I ruled that out, I pulled up the error logs and traced it to a downstream timeout.", active: false },
  { time: "0:21", text: "From there I coordinated with the on-call DB engineer while keeping stakeholders updated.", active: false },
];

const scores = [
  { label: "Communication", value: 82 },
  { label: "Technical depth", value: 74 },
  { label: "Structure", value: 88 },
];

export default function PlaybackPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <PlaybackContent params={params} />
    </Suspense>
  );
}

// `params` is only resolved in here so the Suspense boundary above can
// stream a fallback instead of blocking the whole route on it (required
// under Cache Components, see next.config.ts).
async function PlaybackContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Session {id}</CardTitle>
          <Button variant="outline" size="sm">
            <Play className="size-4" />
            Play audio
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {transcript.map((line) => (
            <div
              key={line.time}
              className={
                line.active
                  ? "rounded-md bg-primary/10 p-2 text-sm"
                  : "p-2 text-sm text-muted-foreground"
              }
            >
              <span className="mr-2 font-mono text-xs">{line.time}</span>
              {line.text}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI feedback</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {scores.map((score) => (
            <div key={score.label} className="flex items-center justify-between">
              <span className="text-sm">{score.label}</span>
              <Badge variant="secondary">{score.value}</Badge>
            </div>
          ))}
          <Separator />
          <p className="text-muted-foreground text-sm">
            Clear incident timeline and good stakeholder communication. Could
            go deeper on the specific debugging tools used to trace the
            timeout.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
