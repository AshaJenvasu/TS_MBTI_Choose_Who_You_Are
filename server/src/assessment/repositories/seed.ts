import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { findReferenceDataDrift, formatDriftReport } from "./reference-data-drift";
import { seedReferenceData } from "./seed-reference-data";

// CLI wrapper for `bun run db:seed`: owns the connection, the upserts live in seedReferenceData.
// Run by hand only; nothing runs it automatically on a deployed database.

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://mbti:mbti@localhost:5433/mbti",
});
const db = drizzle(pool);

await seedReferenceData(db);

// The seed never deletes, so say which rows it does not know. Exit 1 so it is not missed.
const drift = await findReferenceDataDrift(db);
if (drift.length > 0) {
  console.error(formatDriftReport(drift));
  process.exitCode = 1;
}

await pool.end();
