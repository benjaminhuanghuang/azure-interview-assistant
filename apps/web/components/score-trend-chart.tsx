// recharts touches the DOM, so it has to live in a client component — the
// dashboard page itself stays a server component and just renders this.
"use client";

import { Line, LineChart, CartesianGrid, XAxis } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

const trendConfig = {
  communication: { label: "Communication", color: "var(--chart-1)" },
  technical: { label: "Technical depth", color: "var(--chart-2)" },
  structure: { label: "Structure", color: "var(--chart-3)" },
} satisfies ChartConfig;

export function ScoreTrendChart({
  data,
}: {
  data: { session: string; communication: number; technical: number; structure: number }[];
}) {
  return (
    <ChartContainer config={trendConfig} className="h-64 w-full">
      <LineChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="session" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Line
          dataKey="communication"
          type="monotone"
          stroke="var(--color-communication)"
          strokeWidth={2}
          dot={false}
        />
        <Line
          dataKey="technical"
          type="monotone"
          stroke="var(--color-technical)"
          strokeWidth={2}
          dot={false}
        />
        <Line
          dataKey="structure"
          type="monotone"
          stroke="var(--color-structure)"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ChartContainer>
  );
}
