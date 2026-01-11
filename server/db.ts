import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

function getConnectionConfig() {
  if (process.env.PGHOST && process.env.PGHOST !== 'localhost') {
    return {
      host: process.env.PGHOST,
      port: parseInt(process.env.PGPORT || '5432'),
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
      ssl: process.env.PGHOST.includes('neon') ? { rejectUnauthorized: false } : false,
    };
  }
  
  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost')) {
    return { connectionString: process.env.DATABASE_URL };
  }
  
  throw new Error(
    "Database configuration must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool(getConnectionConfig());
export const db = drizzle(pool, { schema });
