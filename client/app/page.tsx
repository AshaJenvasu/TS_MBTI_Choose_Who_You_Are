import { QuestionsSmokeScreen } from "@/features/assessment/components/questions-smoke-screen";

// Smoke page. Page routes must never start with /api (ADR-007): that prefix belongs to the API.
export default function Home() {
  return <QuestionsSmokeScreen />;
}
