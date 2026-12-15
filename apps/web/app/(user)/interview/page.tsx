// Voice interview page: TTS plays each question, shows a waveform while the
// user answers, and supports mid-sentence interruption.
// Mic capture, TTS playback, and the waveform are not wired up yet — the
// bars below are a static visual placeholder until that's built.
"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { Mic, MicOff, PhoneOff } from "lucide-react";

const question = {
  index: 3,
  total: 8,
  text: "Tell me about a time you had to debug a production incident under pressure. What was your process?",
};

const waveformBars = [4, 8, 14, 20, 12, 18, 9, 22, 11, 16, 7, 13, 19, 10, 15];

export default function InterviewPage() {
  const [muted, setMuted] = useState(false);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <Badge variant="outline">
          Question {question.index} of {question.total}
        </Badge>
        <span className="text-muted-foreground text-sm">04:12 elapsed</span>
      </div>
      <Progress value={(question.index / question.total) * 100} />

      <Card>
        <CardContent className="flex flex-col items-center gap-8 py-10 text-center">
          <p className="text-xl font-medium text-balance">{question.text}</p>

          <div className="flex h-16 items-end gap-1">
            {waveformBars.map((height, i) => (
              <span
                key={i}
                className={cn(
                  "w-1.5 rounded-full bg-primary/70 transition-all",
                  muted && "bg-muted-foreground/30",
                )}
                style={{ height: `${height * 2}px` }}
              />
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant={muted ? "secondary" : "outline"}
              size="icon"
              className="size-12 rounded-full"
              onClick={() => setMuted((m) => !m)}
            >
              {muted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
            </Button>
            <Button variant="destructive" size="lg" className="rounded-full">
              <PhoneOff className="size-4" />
              End interview
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
