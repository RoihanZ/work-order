// src/modules/work-orders/policy.ts
import {
  User,
  WorkOrder,
  WorkOrderStatus,
  canTransitionStatus,
} from "./domain";

export function canReadWorkOrder(user: User, order: WorkOrder): boolean {
  if (user.role === "admin") return true;
  if (user.role === "requester") return order.requesterId === user.id;
  if (user.role === "technician") {
    return order.assigneeId === user.id || order.status === "open";
  }
  return false;
}

export function canAssignTechnician(user: User): boolean {
  return user.role === "admin";
}

export function canChangeStatus(
  user: User,
  order: WorkOrder,
  nextStatus: WorkOrderStatus,
): boolean {
  if (!canTransitionStatus(order.status, nextStatus)) {
    return false;
  }

  if (user.role === "admin") {
    return true;
  }

  if (user.role === "technician") {
    const isAssigned = order.assigneeId === user.id;
    const isTechAllowedTarget =
      nextStatus === "in_progress" || nextStatus === "resolved";
    return isAssigned && isTechAllowedTarget;
  }

  // requester tidak boleh mengubah status kerja/penutupan tiket
  return false;
}
