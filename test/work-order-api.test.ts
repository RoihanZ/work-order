// test/work-order-api.test.ts
import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { NextRequest } from "next/server";
import { createTestDb, SeededUsers } from "./helpers/seed-users";
import { WorkOrderRepository } from "../src/db/work-order-repository";
import { WorkOrderService } from "../src/modules/work-orders/service";
import { WorkOrderContext } from "../src/modules/work-orders/factory";
import { handlePostWorkOrder as createOrderRoute } from "../app/api/work-orders/route";
import { GET as getOrderByIdRoute } from "../app/api/work-orders/[id]/route";
import { PATCH as updateStatusRoute } from "../app/api/work-orders/[id]/status/route";

describe("Work Order API Integration Tests", () => {
  let db: Database.Database;
  let users: SeededUsers;
  let ctx: WorkOrderContext;

  beforeEach(() => {
    const setup = createTestDb();
    db = setup.db;
    users = setup.users;
    const repo = new WorkOrderRepository(db);
    ctx = { repo, service: new WorkOrderService(repo) };
  });

  afterEach(() => {
    db.close();
  });

  it("returns 401 when Authorization header is missing", async () => {
    const req = new NextRequest("http://localhost/api/work-orders/wo_1");
    const res = await getOrderByIdRoute(
      req,
      { params: Promise.resolve({ id: "wo_1" }) },
      ctx,
    );

    assert.equal(res.status, 401);
  });

  it("returns 403 when requester tries to access another user work order", async () => {
    const createReq = new NextRequest("http://localhost/api/work-orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${users.requester.token}`,
      },
      body: JSON.stringify({
        title: "Broken chair",
        description: "Wheel detached on meeting room chair",
      }),
    });

    const createRes = await createOrderRoute(createReq, ctx);
    assert.equal(createRes.status, 201);
    const createdBody = (await createRes.json()) as { item: { id: string } };

    const readReq = new NextRequest(
      `http://localhost/api/work-orders/${createdBody.item.id}`,
      {
        headers: {
          Authorization: `Bearer ${users.otherRequester.token}`,
        },
      },
    );

    const readRes = await getOrderByIdRoute(
      readReq,
      { params: Promise.resolve({ id: createdBody.item.id }) },
      ctx,
    );

    assert.equal(readRes.status, 403);
  });

  it("returns 403 when technician attempts to transition to closed", async () => {
    const order = ctx.repo.createWorkOrder({
      id: "wo_test_1",
      title: "Network switch reboot",
      description: "intermittent drop on rack 2",
      requesterId: users.requester.id,
      now: new Date().toISOString(),
    });
    ctx.repo.assignTechnician(
      order.id,
      users.technician.id,
      new Date().toISOString(),
    );
    ctx.repo.updateStatus(order.id, "in_progress", new Date().toISOString());
    ctx.repo.updateStatus(order.id, "resolved", new Date().toISOString());

    const patchReq = new NextRequest(
      `http://localhost/api/work-orders/${order.id}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${users.technician.token}`,
        },
        body: JSON.stringify({ status: "closed" }),
      },
    );

    const patchRes = await updateStatusRoute(
      patchReq,
      { params: Promise.resolve({ id: order.id }) },
      ctx,
    );

    assert.equal(patchRes.status, 403);
  });
});
