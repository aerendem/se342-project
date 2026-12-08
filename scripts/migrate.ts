import type { SQL } from "bun";
import { readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { connect, root } from "../src/db/client";

export async function migrate(client: SQL) {
  await client.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(3422026)`;
    await tx`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`;
    for (const name of (await readdir(resolve(root, "database/migrations"))).filter((n) => n.endsWith(".sql")).sort()) {
      const source = await Bun.file(resolve(root, "database/migrations", name)).text();
      const checksum = new Bun.CryptoHasher("sha256").update(source).digest("hex");
      const previous = await tx`SELECT checksum FROM schema_migrations WHERE name = ${name}`;
      if (previous.length) {
        if (previous[0].checksum !== checksum) throw new Error(`${name}: uygulanmış migration değiştirilemez; yeni migration ekleyin.`);
        continue;
      }
      await tx.unsafe(source); // Repository-owned migrations only, never user input.
      await tx`INSERT INTO schema_migrations (name, checksum) VALUES (${name}, ${checksum})`;
      console.log(`Uygulandı: ${name}`);
    }
  });
}
if (import.meta.main) {
  const client = connect();
  try { await migrate(client); } finally { await client.close(); }
}
