// Admin page: manage the question bank, view LLM costs and failed jobs,
// and re-run jobs from the dead-letter queue.
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, RotateCcw } from "lucide-react";

const questions = [
  { id: "q1", prompt: "Tell me about a challenging production incident.", category: "Behavioral" },
  { id: "q2", prompt: "Design a URL shortener.", category: "System design" },
  { id: "q3", prompt: "Explain how an index speeds up a query.", category: "Technical" },
];

const failedJobs = [
  { id: "j1", session: "s9", stage: "scoring", failedAt: "2026-12-13 09:21", error: "LLM request timed out" },
  { id: "j2", session: "s7", stage: "transcribe", failedAt: "2026-12-11 22:05", error: "Audio blob not found" },
];

export default function AdminPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Admin</h1>
        <p className="text-muted-foreground text-sm">
          Question bank, pipeline jobs, and LLM cost oversight.
        </p>
      </div>

      <Tabs defaultValue="questions">
        <TabsList>
          <TabsTrigger value="questions">Question bank</TabsTrigger>
          <TabsTrigger value="jobs">
            Jobs
            {failedJobs.length > 0 && (
              <Badge variant="destructive" className="ml-1">
                {failedJobs.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="questions">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Questions</CardTitle>
              <Button size="sm">
                <Plus className="size-4" />
                Add question
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Prompt</TableHead>
                    <TableHead>Category</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {questions.map((q) => (
                    <TableRow key={q.id}>
                      <TableCell>{q.prompt}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{q.category}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jobs">
          <Card>
            <CardHeader>
              <CardTitle>Dead-letter queue</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Failed at</TableHead>
                    <TableHead>Error</TableHead>
                    <TableHead className="text-right">Retry</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {failedJobs.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell>{job.session}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{job.stage}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {job.failedAt}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {job.error}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <RotateCcw className="size-4" />
                          Retry
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
