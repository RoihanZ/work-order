// src/app/api/work-orders/[id]/status/route.ts
import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerToken } from "../../../../../src/modules/auth/authenticate";
import { WorkOrderStatus } from "../../../../../src/modules/work-orders/domain";
import {
  createWorkOrderContext,
  WorkOrderContext,
} from "../../../../../src/modules/work-orders/factory";
import { toHttpErrorResponse } from "../../_http";

interface RouteParams {
  params: Promise<{ id: string }> | { id: string };
}

const VALID_STATUSES: WorkOrderStatus[] = [
  "open",
  "in_progress",
  "resolved",
  "closed",
];

export async function PATCH(
  req: NextRequest,
  context: RouteParams,
  injectedCtx?: WorkOrderContext,
) {
  try {
    const { repo, service } = injectedCtx ?? createWorkOrderContext();
    const user = authenticateBearerToken(
      req.headers.get("authorization"),
      repo,
    );

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const nextStatus = body.status as WorkOrderStatus;
    if (!VALID_STATUSES.includes(nextStatus)) {
      return NextResponse.json(
        { error: "Invalid work order status" },
        { status: 400 },
      );
    }

    const resolvedParams = await Promise.resolve(context.params);
    const updated = service.transitionWorkOrderStatus(
      user,
      resolvedParams.id,
      nextStatus,
    );

    return NextResponse.json({ item: updated }, { status: 200 });
  } catch (err) {
    return toHttpErrorResponse(err);
  }
}
