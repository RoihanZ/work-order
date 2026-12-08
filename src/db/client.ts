import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { CREATE_TABLES_SQL } from "./schema";

export function createDbConnection(dbPath = "data/work-order.db") {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.exec(CREATE_TABLES_SQL);
  return db;
}
