// src/modules/work-orders/errors.ts
export class DomainError extends Error {
  constructor(
    public readonly code:
      "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "BAD_REQUEST",
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}
