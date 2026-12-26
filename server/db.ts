import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("===========================================");
  console.error("FATAL ERROR: DATABASE_URL is not set.");
  console.error("You must add a PostgreSQL database and");
  console.error("put its connection string in DATABASE_URL.");
  console.error("Go to: Dashboard > Your Service > Environment");
  console.error("and add DATABASE_URL with your PostgreSQL URL.");
  console.error("===========================================");
  process.exit(1);
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Hosted databases close idle connections. Without this handler that crashes the server.
pool.on("error", (err) => {
  console.error("Idle database connection closed:", err.message);
});

export const db = drizzle(pool, { schema });
