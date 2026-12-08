// src/db/seed.ts
import { createDbConnection } from "./client";
import { WorkOrderRepository } from "./work-order-repository";

export function runSeed(dbPath?: string) {
  const db = createDbConnection(dbPath);
  const repo = new WorkOrderRepository(db);

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, role, token)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertUser.run(
    "usr_req_1",
    "Rina Requester",
    "rina.req@example.com",
    "requester",
    "tok_req_1",
  );
  insertUser.run(
    "usr_req_2",
    "Budi Requester",
    "budi.req@example.com",
    "requester",
    "tok_req_2",
  );
  insertUser.run(
    "usr_tech_1",
    "Tono Technician",
    "tono.tech@example.com",
    "technician",
    "tok_tech_1",
  );
  insertUser.run(
    "usr_admin_1",
    "Maya Admin",
    "maya.admin@example.com",
    "admin",
    "tok_admin_1",
  );

  const existingOrders = repo.listWorkOrders();
  if (existingOrders.length === 0) {
    const now = new Date().toISOString();
    repo.createWorkOrder({
      id: "wo_seed_001",
      title: "Meeting Room Projector Flickering",
      description:
        "HDMI signal drops intermittently during presentations in Room A.",
      requesterId: "usr_req_1",
      now,
    });

    repo.createWorkOrder({
      id: "wo_seed_002",
      title: "Pantry Sink Slow Drain",
      description: "Water drains slowly after washing dishes on the 2nd floor.",
      requesterId: "usr_req_2",
      now,
    });
  }

  return db;
}

if (require.main === module) {
  const db = runSeed();
  db.close();
  console.log("Seed completed for work-order SQLite database.");
}
