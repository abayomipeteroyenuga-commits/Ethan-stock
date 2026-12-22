import "server-only";
import { Pool, type PoolClient } from "pg";

const globalForPg = globalThis as typeof globalThis & { ethanStockPool?: Pool };
export const pool = globalForPg.ethanStockPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined,
});
if (process.env.NODE_ENV !== "production") globalForPg.ethanStockPool = pool;

export async function withUserTransaction<T>(userId: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.user_id', $1, true)", [userId]);
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
