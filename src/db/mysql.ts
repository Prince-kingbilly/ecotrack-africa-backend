import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import dotenv from 'dotenv';

dotenv.config();

// For development, use SQLite instead of MySQL
const isDevelopment = process.env.NODE_ENV !== 'production';

let db: Database | null = null;

export type DbResult<T = any[]> = T[];
export type InsertResult = { lastID: number; changes: number };

// Initialize SQLite database
async function initDb() {
  if (isDevelopment && !db) {
    db = await open({
      filename: './ecotrack_africa.db',
      driver: sqlite3.Database,
    });

    // Enable foreign keys
    await db.exec('PRAGMA foreign_keys = ON;');

    console.log('✅ SQLite database connected');
  }
  return db;
}

// MySQL-style execute function for compatibility
export async function execute<T = any>(
  sql: string,
  params?: any[]
): Promise<[T, any[]]> {
  if (isDevelopment) {
    const database = await initDb();
    if (!database) throw new Error('Database not initialized');

    const result = await database.all(sql, params);
    return [result as T, []];
  }

  // Original MySQL code would go here if needed for production
  throw new Error('MySQL not implemented for production');
}

// MySQL-style query function for compatibility
export async function query<T = any>(
  sql: string,
  params?: any[]
): Promise<[T, any[]]> {
  return execute<T>(sql, params);
}

// Get connection for transactions etc.
export async function getConnection() {
  if (isDevelopment) {
    return await initDb();
  }
  throw new Error('Connection not implemented for production');
}

// Export default for compatibility
export default {
  execute,
  query,
  getConnection,
};

