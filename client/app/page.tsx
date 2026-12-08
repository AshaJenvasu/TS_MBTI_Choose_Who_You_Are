import { QuestionsSmoke } from "@/components/questions-smoke";

// Smoke page. Page routes must never start with /api (ADR-007): that prefix belongs to the API.
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[480px] px-4 py-6 md:max-w-3xl md:py-10">
      <h1 className="mb-4 text-2xl font-semibold md:text-3xl">Pipe check</h1>
      <p className="mb-6 text-sm opacity-70">GET /api/questions through the dev proxy.</p>
      <QuestionsSmoke />
    </main>
  );
}
