// src/modules/work-orders/service.ts
import crypto from "node:crypto";
import { WorkOrderRepository } from "../../db/work-order-repository";
import { User, WorkOrder, WorkOrderStatus } from "./domain";
import { DomainError } from "./errors";
import {
  canAssignTechnician,
  canChangeStatus,
  canReadWorkOrder,
} from "./policy";

export class WorkOrderService {
  constructor(private readonly repo: WorkOrderRepository) {}

  createWorkOrder(
    user: User,
    input: { title: string; description: string },
  ): WorkOrder {
    const title = input.title.trim();
    const description = input.description.trim();

    if (!title || !description) {
      throw new DomainError(
        "BAD_REQUEST",
        "Title and description are required",
      );
    }

    const now = new Date().toISOString();
    const id = `wo_${crypto.randomUUID()}`;

    return this.repo.createWorkOrder({
      id,
      title,
      description,
      requesterId: user.id,
      now,
    });
  }

  listWorkOrders(user: User): WorkOrder[] {
    const all = this.repo.listWorkOrders();
    return all.filter((order) => canReadWorkOrder(user, order));
  }

  getWorkOrderById(user: User, id: string): WorkOrder {
    const order = this.repo.findWorkOrderById(id);
    if (!order) {
      throw new DomainError("NOT_FOUND", "Work order not found");
    }
    if (!canReadWorkOrder(user, order)) {
      throw new DomainError(
        "FORBIDDEN",
        "You do not have access to this work order",
      );
    }
    return order;
  }

  assignTechnician(user: User, orderId: string, assigneeId: string): WorkOrder {
    if (!canAssignTechnician(user)) {
      throw new DomainError("FORBIDDEN", "Only admin can assign a technician");
    }

    const order = this.repo.findWorkOrderById(orderId);
    if (!order) {
      throw new DomainError("NOT_FOUND", "Work order not found");
    }

    const assignee = this.repo.findUserById(assigneeId);
    if (!assignee || assignee.role !== "technician") {
      throw new DomainError(
        "BAD_REQUEST",
        "Assignee must be a valid technician",
      );
    }

    const updated = this.repo.assignTechnician(
      orderId,
      assigneeId,
      new Date().toISOString(),
    );
    if (!updated) {
      throw new DomainError("NOT_FOUND", "Work order not found");
    }
    return updated;
  }

  transitionWorkOrderStatus(
    user: User,
    orderId: string,
    nextStatus: WorkOrderStatus,
  ): WorkOrder {
    const order = this.repo.findWorkOrderById(orderId);
    if (!order) {
      throw new DomainError("NOT_FOUND", "Work order not found");
    }

    if (!canChangeStatus(user, order, nextStatus)) {
      throw new DomainError(
        "FORBIDDEN",
        `Role "${user.role}" cannot transition status from "${order.status}" to "${nextStatus}"`,
      );
    }

    const updated = this.repo.updateStatus(
      orderId,
      nextStatus,
      new Date().toISOString(),
    );
    if (!updated) {
      throw new DomainError("NOT_FOUND", "Work order not found");
    }
    return updated;
  }
}
