// src/modules/work-orders/domain.ts
export type Role = "requester" | "technician" | "admin";

export type WorkOrderStatus = "open" | "in_progress" | "resolved" | "closed";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  token: string;
}

export interface WorkOrder {
  id: string;
  title: string;
  description: string;
  status: WorkOrderStatus;
  requesterId: string;
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
}

export const ALLOWED_TRANSITIONS: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  open: ["in_progress"],
  in_progress: ["resolved"],
  resolved: ["closed"],
  closed: [],
};

export function canTransitionStatus(
  from: WorkOrderStatus,
  to: WorkOrderStatus,
): boolean {
  if (from === to) return false;
  return ALLOWED_TRANSITIONS[from].includes(to);
}
