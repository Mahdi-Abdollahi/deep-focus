import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'path';

const sqlite = new Database(path.join(process.cwd(), 'database.sqlite'));
export const db = drizzle(sqlite, { schema });

// Run migrations
try {
  migrate(db, { migrationsFolder: path.join(process.cwd(), 'drizzle/migrations') });
} catch (error: any) {
  // Ignore errors if tables already exist (development)
  if (error?.cause?.code !== 'SQLITE_ERROR' || !error?.message?.includes('already exists')) {
    console.error('Migration error:', error);
  }
}

