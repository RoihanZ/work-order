// src/modules/work-orders/factory.ts
import Database from "better-sqlite3";
import { createDbConnection } from "../../db/client";
import { WorkOrderRepository } from "../../db/work-order-repository";
import { WorkOrderService } from "./service";

export interface WorkOrderContext {
  repo: WorkOrderRepository;
  service: WorkOrderService;
}

let defaultDb: Database.Database | null = null;

export function createWorkOrderContext(
  db?: Database.Database,
): WorkOrderContext {
  const targetDb =
    db ??
    (defaultDb ??= createDbConnection(
      process.env.WORK_ORDER_DB_PATH ?? "data/work-order.db",
    ));

  const repo = new WorkOrderRepository(targetDb);
  const service = new WorkOrderService(repo);

  return { repo, service };
}
