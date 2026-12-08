// test/helpers/seed-users.ts
import Database from "better-sqlite3";
import { createDbConnection } from "../../src/db/client";
import { Role } from "../../src/modules/work-orders/domain";

export interface SeededUsers {
  requester: { id: string; token: string; role: Role };
  otherRequester: { id: string; token: string; role: Role };
  technician: { id: string; token: string; role: Role };
  admin: { id: string; token: string; role: Role };
}

export function createTestDb(): { db: Database.Database; users: SeededUsers } {
  const db = createDbConnection(":memory:");

  const users: SeededUsers = {
    requester: { id: "usr_req_1", token: "tok_req_1", role: "requester" },
    otherRequester: { id: "usr_req_2", token: "tok_req_2", role: "requester" },
    technician: { id: "usr_tech_1", token: "tok_tech_1", role: "technician" },
    admin: { id: "usr_admin_1", token: "tok_admin_1", role: "admin" },
  };

  const insert = db.prepare(
    "INSERT INTO users (id, name, email, role, token) VALUES (?, ?, ?, ?, ?)",
  );

  insert.run(
    users.requester.id,
    "Requester One",
    "req1@example.com",
    "requester",
    users.requester.token,
  );
  insert.run(
    users.otherRequester.id,
    "Requester Two",
    "req2@example.com",
    "requester",
    users.otherRequester.token,
  );
  insert.run(
    users.technician.id,
    "Tech One",
    "tech1@example.com",
    "technician",
    users.technician.token,
  );
  insert.run(
    users.admin.id,
    "Admin One",
    "admin1@example.com",
    "admin",
    users.admin.token,
  );

  return { db, users };
}
