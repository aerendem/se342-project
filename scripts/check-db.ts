import { connect, database } from "../src/db/client";
import { users, projects } from "../src/db/schema";
const client = connect();
try {
  const db = database(client);
  const result = await client`SELECT current_database() AS database, version() AS version`;
  const people = await db.select({ id: users.id, role: users.role }).from(users);
  const projectList = await db.select({ title: projects.title }).from(projects);
  console.log(JSON.stringify({ ...result[0], users: people.length, projects: projectList }, null, 2));
} finally { await client.close(); }
