// Analytics dashboard: trend charts across dimensions like communication,
// technical depth, and structure.
// Mock data below stands in for a future `GET /interviews` call once
// apps/api/app/repositories/cosmos_repository.py is implemented.
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScoreTrendChart } from "@/components/score-trend-chart";
import { ArrowUpRight, Plus } from "lucide-react";

const stats = [
  { label: "Sessions completed", value: "12" },
  { label: "Average score", value: "78" },
  { label: "Strongest dimension", value: "Structure" },
  { label: "Needs work", value: "Technical depth" },
];

const trend = [
  { session: "1", communication: 60, technical: 55, structure: 65 },
  { session: "2", communication: 64, technical: 58, structure: 68 },
  { session: "3", communication: 70, technical: 60, structure: 72 },
  { session: "4", communication: 72, technical: 66, structure: 75 },
  { session: "5", communication: 78, technical: 70, structure: 80 },
  { session: "6", communication: 82, technical: 74, structure: 84 },
];

const recentSessions = [
  { id: "s6", date: "2026-12-14", role: "Backend Engineer", score: 84 },
  { id: "s5", date: "2026-12-10", role: "Backend Engineer", score: 78 },
  { id: "s4", date: "2026-12-05", role: "Backend Engineer", score: 75 },
];

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            Your interview practice history and trends.
          </p>
        </div>
        <Button asChild>
          <Link href="/interview">
            <Plus className="size-4" />
            New Interview
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Score trend</CardTitle>
          <CardDescription>Across your last 6 sessions</CardDescription>
        </CardHeader>
        <CardContent>
          <ScoreTrendChart data={trend} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Score</TableHead>
                <TableHead className="text-right">Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentSessions.map((session) => (
                <TableRow key={session.id}>
                  <TableCell>{session.date}</TableCell>
                  <TableCell>{session.role}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{session.score}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/playback/${session.id}`}>
                        View
                        <ArrowUpRight className="size-4" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
