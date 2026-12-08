// src/app/api/work-orders/[id]/assign/route.ts
import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerToken } from "../../../../../src/modules/auth/authenticate";
import {
  createWorkOrderContext,
  WorkOrderContext,
} from "../../../../../src/modules/work-orders/factory";
import { toHttpErrorResponse } from "../../_http";

interface RouteParams {
  params: Promise<{ id: string }> | { id: string };
}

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
    if (
      !body ||
      typeof body !== "object" ||
      typeof body.assigneeId !== "string"
    ) {
      return NextResponse.json(
        { error: "assigneeId is required" },
        { status: 400 },
      );
    }

    const resolvedParams = await Promise.resolve(context.params);
    const updated = service.assignTechnician(
      user,
      resolvedParams.id,
      body.assigneeId,
    );

    return NextResponse.json({ item: updated }, { status: 200 });
  } catch (err) {
    return toHttpErrorResponse(err);
  }
}
