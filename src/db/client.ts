import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import * as schema from "./schema";

export const root = resolve(import.meta.dir, "../..");
export function connect(databaseUrl = process.env.DATABASE_URL, databaseName?: string): SQL {
  if (databaseUrl) return new SQL(databaseUrl, { max: 5, connectionTimeout: 5 });
  const config = Bun.file(resolve(root, ".context/db-config.json"));
  if (!config.size) throw new Error("DATABASE_URL tanımlayın veya bun run db:local çalıştırın.");
  const local = JSON.parse(readFileSync(config.name!, "utf8")) as {
    path: string; port: number; username: string; database: string;
  };
  return new SQL({ ...local, ...(databaseName ? { database: databaseName } : {}), max: 5, connectionTimeout: 5 });
}
export function database(client: SQL) { return drizzle({ client, schema }); }
