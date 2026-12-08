import { existsSync, mkdirSync, chmodSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { userInfo } from "node:os";

const root = resolve(import.meta.dir, "..");
const context = join(root, ".context");
const data = join(context, "postgres");
const socket = join(context, "pg");
const candidates = [process.env.PG_BIN, "/opt/homebrew/opt/postgresql@16/bin", "/usr/local/opt/postgresql@16/bin", "/usr/lib/postgresql/16/bin"];
const bin = candidates.find((p) => p && existsSync(join(p, "pg_ctl")));
const executable = (name: string) => bin ? join(bin, name) : (Bun.which(name) ?? name);
function run(name: string, args: string[]) {
  const result = Bun.spawnSync([executable(name), ...args], { stdout: "inherit", stderr: "inherit" });
  if (result.exitCode !== 0) throw new Error(`${name} başarısız (${result.exitCode}). PG_BIN ile PostgreSQL 16 bin dizinini belirtin.`);
}
if (process.argv[2] === "stop") {
  run("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
} else {
  mkdirSync(context, { recursive: true });
  mkdirSync(socket, { recursive: true, mode: 0o700 });
  chmodSync(socket, 0o700);
  if (!existsSync(join(data, "PG_VERSION"))) run("initdb", ["-D", data, "--auth-local=trust", "--auth-host=scram-sha-256", "--encoding=UTF8", "--locale=C"]);
  const running = Bun.spawnSync([executable("pg_ctl"), "-D", data, "status"], { stdout: "ignore", stderr: "ignore" });
  if (running.exitCode !== 0) run("pg_ctl", ["-D", data, "-l", join(context, "postgres.log"), "-o", `-k '${socket}' -p 55432 -c listen_addresses='' -c unix_socket_permissions=0700`, "-w", "start"]);
  const args = ["-h", socket, "-p", "55432"];
  for (const name of ["proje_takip", "proje_takip_test"]) {
    const found = Bun.spawnSync([executable("psql"), ...args, "-d", "postgres", "-tAc", `SELECT 1 FROM pg_database WHERE datname='${name}'`]);
    if (found.exitCode !== 0) throw new Error("Yerel PostgreSQL kontrol edilemedi.");
    if (found.stdout.toString().trim() !== "1") run("createdb", [...args, name]);
  }
  writeFileSync(join(context, "db-config.json"), JSON.stringify({ path: socket, port: 55432, username: userInfo().username, database: "proje_takip" }, null, 2), { mode: 0o600 });
  console.log("PostgreSQL hazır: proje_takip ve proje_takip_test. TCP kapalı; çalışma alanına özel Unix soketi kullanılıyor.");
}
