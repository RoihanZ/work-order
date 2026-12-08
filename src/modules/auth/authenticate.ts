// src/modules/auth/authenticate.ts
import { WorkOrderRepository } from "../../db/work-order-repository";
import { User } from "../work-orders/domain";
import { DomainError } from "../work-orders/errors";

export function authenticateBearerToken(
  authHeader: string | null,
  repo: WorkOrderRepository,
): User {
  if (!authHeader) {
    throw new DomainError("UNAUTHENTICATED", "Missing Authorization header");
  }

  const [scheme, token] = authHeader.trim().split(/\s+/);
  if (scheme !== "Bearer" || !token) {
    throw new DomainError(
      "UNAUTHENTICATED",
      "Invalid Authorization header format",
    );
  }

  const user = repo.findUserByToken(token);
  if (!user) {
    throw new DomainError("UNAUTHENTICATED", "Invalid token");
  }

  return user;
}
