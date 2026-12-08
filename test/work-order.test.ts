// test/work-order.test.ts
import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { createTestDb, SeededUsers } from "./helpers/seed-users";
import { WorkOrderRepository } from "../src/db/work-order-repository";
import { authenticateBearerToken } from "../src/modules/auth/authenticate";
import { WorkOrderService } from "../src/modules/work-orders/service";
import { DomainError } from "../src/modules/work-orders/errors";

describe("Work Order Auth, Policy, and State Transitions", () => {
  let db: Database.Database;
  let users: SeededUsers;
  let repo: WorkOrderRepository;
  let service: WorkOrderService;

  beforeEach(() => {
    const setup = createTestDb();
    db = setup.db;
    users = setup.users;
    repo = new WorkOrderRepository(db);
    service = new WorkOrderService(repo);
  });

  afterEach(() => {
    db.close();
  });

  it("rejects missing or invalid bearer token with UNAUTHENTICATED (401)", () => {
    assert.throws(
      () => authenticateBearerToken(null, repo),
      (err: unknown) =>
        err instanceof DomainError && err.code === "UNAUTHENTICATED",
    );

    assert.throws(
      () => authenticateBearerToken("Bearer invalid_token", repo),
      (err: unknown) =>
        err instanceof DomainError && err.code === "UNAUTHENTICATED",
    );
  });

  it("prevents requester from reading another requester work order with FORBIDDEN (403)", () => {
    const reqUser = authenticateBearerToken(
      `Bearer ${users.requester.token}`,
      repo,
    );
    const otherReqUser = authenticateBearerToken(
      `Bearer ${users.otherRequester.token}`,
      repo,
    );

    const created = service.createWorkOrder(reqUser, {
      title: "AC leaking in room B2",
      description: "Water dripping onto desk",
    });

    assert.throws(
      () => service.getWorkOrderById(otherReqUser, created.id),
      (err: unknown) => err instanceof DomainError && err.code === "FORBIDDEN",
    );
  });

  it("blocks technician from closing a resolved ticket with FORBIDDEN (403)", () => {
    const reqUser = authenticateBearerToken(
      `Bearer ${users.requester.token}`,
      repo,
    );
    const adminUser = authenticateBearerToken(
      `Bearer ${users.admin.token}`,
      repo,
    );
    const techUser = authenticateBearerToken(
      `Bearer ${users.technician.token}`,
      repo,
    );

    const order = service.createWorkOrder(reqUser, {
      title: "Printer paper jam",
      description: "Floor 2 printer jams frequently",
    });

    service.assignTechnician(adminUser, order.id, users.technician.id);
    service.transitionWorkOrderStatus(techUser, order.id, "in_progress");
    service.transitionWorkOrderStatus(techUser, order.id, "resolved");

    assert.throws(
      () => service.transitionWorkOrderStatus(techUser, order.id, "closed"),
      (err: unknown) => err instanceof DomainError && err.code === "FORBIDDEN",
    );
  });

  it("allows full happy-path lifecycle from open to closed with admin", () => {
    const reqUser = authenticateBearerToken(
      `Bearer ${users.requester.token}`,
      repo,
    );
    const adminUser = authenticateBearerToken(
      `Bearer ${users.admin.token}`,
      repo,
    );
    const techUser = authenticateBearerToken(
      `Bearer ${users.technician.token}`,
      repo,
    );

    const created = service.createWorkOrder(reqUser, {
      title: "Replace hallway LED tube",
      description: "Flickering near meeting room",
    });
    assert.equal(created.status, "open");

    service.assignTechnician(adminUser, created.id, users.technician.id);
    const inProgress = service.transitionWorkOrderStatus(
      techUser,
      created.id,
      "in_progress",
    );
    assert.equal(inProgress.status, "in_progress");

    const resolved = service.transitionWorkOrderStatus(
      techUser,
      created.id,
      "resolved",
    );
    assert.equal(resolved.status, "resolved");

    const closed = service.transitionWorkOrderStatus(
      adminUser,
      created.id,
      "closed",
    );
    assert.equal(closed.status, "closed");
  });
});
