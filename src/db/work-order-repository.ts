// src/db/work-order-repository.ts
import Database from "better-sqlite3";
import {
  User,
  WorkOrder,
  WorkOrderStatus,
} from "../modules/work-orders/domain";

interface WorkOrderRow {
  id: string;
  title: string;
  description: string;
  status: WorkOrderStatus;
  requester_id: string;
  assignee_id: string | null;
  created_at: string;
  updated_at: string;
}

function mapRowToWorkOrder(row: WorkOrderRow): WorkOrder {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    requesterId: row.requester_id,
    assigneeId: row.assignee_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class WorkOrderRepository {
  constructor(private readonly db: Database.Database) {}

  findUserByToken(token: string): User | null {
    const row = this.db
      .prepare("SELECT id, name, email, role, token FROM users WHERE token = ?")
      .get(token) as User | undefined;

    return row ?? null;
  }

  findUserById(id: string): User | null {
    const row = this.db
      .prepare("SELECT id, name, email, role, token FROM users WHERE id = ?")
      .get(id) as User | undefined;

    return row ?? null;
  }

  createWorkOrder(input: {
    id: string;
    title: string;
    description: string;
    requesterId: string;
    now: string;
  }): WorkOrder {
    this.db
      .prepare(
        `INSERT INTO work_orders (
          id, title, description, status, requester_id, assignee_id, created_at, updated_at
        ) VALUES (?, ?, ?, 'open', ?, NULL, ?, ?)`,
      )
      .run(
        input.id,
        input.title,
        input.description,
        input.requesterId,
        input.now,
        input.now,
      );

    const created = this.findWorkOrderById(input.id);
    if (!created) {
      throw new Error("Failed to load created work order");
    }
    return created;
  }

  findWorkOrderById(id: string): WorkOrder | null {
    const row = this.db
      .prepare("SELECT * FROM work_orders WHERE id = ?")
      .get(id) as WorkOrderRow | undefined;

    return row ? mapRowToWorkOrder(row) : null;
  }

  listWorkOrders(): WorkOrder[] {
    const rows = this.db
      .prepare("SELECT * FROM work_orders ORDER BY created_at DESC")
      .all() as WorkOrderRow[];

    return rows.map(mapRowToWorkOrder);
  }

  assignTechnician(
    id: string,
    assigneeId: string,
    updatedAt: string,
  ): WorkOrder | null {
    const result = this.db
      .prepare(
        `UPDATE work_orders
         SET assignee_id = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(assigneeId, updatedAt, id);

    if (result.changes === 0) return null;
    return this.findWorkOrderById(id);
  }

  updateStatus(
    id: string,
    status: WorkOrderStatus,
    updatedAt: string,
  ): WorkOrder | null {
    const result = this.db
      .prepare(
        `UPDATE work_orders
         SET status = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(status, updatedAt, id);

    if (result.changes === 0) return null;
    return this.findWorkOrderById(id);
  }
}
