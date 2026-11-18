import { connect, database } from "./db/client";
import { sql as query } from "drizzle-orm";

const client = connect();
const db = database(client);
const server = Bun.serve({
  hostname: process.env.HOST ?? "127.0.0.1",
  port: Number(process.env.PORT ?? 3000),
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname !== "/health" || request.method !== "GET") {
      return Response.json({ error: "not_found" }, { status: 404 });
    }
    try {
      await db.execute(query`select 1`);
      return Response.json({ status: "ok", database: "postgresql", phase: "sprint-4-foundation" });
    } catch {
      return Response.json({ status: "unavailable" }, { status: 503 });
    }
  },
});
console.log(`API temel bağlantı kontrolü: ${server.url}health`);
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => { await server.stop(true); await client.close(); process.exit(0); });
}
