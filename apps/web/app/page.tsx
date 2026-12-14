import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8">
      <Badge variant="secondary">Running on Azure</Badge>
      <h1 className="text-4xl font-semibold tracking-tight">
        Interview Assistant
      </h1>
      <p className="max-w-md text-center text-muted-foreground">
        Practice real interviews with an AI interviewer, get scored against a
        rubric, and track your progress over time.
      </p>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Start a practice session</CardTitle>
          <CardDescription>
            Paste a job description and begin a voice interview.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full">Start Interview</Button>
        </CardContent>
      </Card>
    </main>
  );
}
