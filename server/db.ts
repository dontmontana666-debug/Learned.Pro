import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

function getConnectionConfig(): pg.PoolConfig {
  const isProduction = process.env.NODE_ENV === 'production';
  const pgHost = process.env.PGHOST;
  const databaseUrl = process.env.DATABASE_URL;
  
  // In production, prefer DATABASE_URL if it's a valid external URL
  if (isProduction && databaseUrl) {
    // Production DATABASE_URL should not point to localhost or helium
    if (!databaseUrl.includes('localhost') && !databaseUrl.includes('helium')) {
      return { 
        connectionString: databaseUrl,
        ssl: { rejectUnauthorized: false }
      };
    }
  }
  
  // In development or if DATABASE_URL is external, use individual PG vars
  // But only if PGHOST is the internal "helium" host (development) 
  // or an external host like neon
  if (pgHost && pgHost !== 'localhost') {
    const isInternalDev = pgHost === 'helium' || pgHost.includes('helium');
    const isExternalDb = pgHost.includes('neon') || pgHost.includes('postgres');
    
    if (isInternalDev || isExternalDb) {
      return {
        host: pgHost,
        port: parseInt(process.env.PGPORT || '5432'),
        user: process.env.PGUSER,
        password: process.env.PGPASSWORD,
        database: process.env.PGDATABASE,
        ssl: isExternalDb ? { rejectUnauthorized: false } : false,
      };
    }
  }
  
  // Fallback: try DATABASE_URL even if it's not ideal
  if (databaseUrl && !databaseUrl.includes('localhost')) {
    return { 
      connectionString: databaseUrl,
      ssl: { rejectUnauthorized: false }
    };
  }
  
  throw new Error(
    "Database configuration must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool(getConnectionConfig());
export const db = drizzle(pool, { schema });
