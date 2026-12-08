import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerToken } from "../../../../src/modules/auth/authenticate";
import {
  createWorkOrderContext,
  WorkOrderContext,
} from "../../../../src/modules/work-orders/factory";
import { toHttpErrorResponse } from "../_http";

interface RouteParams {
  params: Promise<{ id: string }> | { id: string };
}

export async function GET(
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

    const resolvedParams = await Promise.resolve(context.params);
    const item = service.getWorkOrderById(user, resolvedParams.id);

    return NextResponse.json({ item }, { status: 200 });
  } catch (err) {
    return toHttpErrorResponse(err);
  }
}
