// app/api/work-orders/route.ts
import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerToken } from "../../../src/modules/auth/authenticate";
import {
  createWorkOrderContext,
  WorkOrderContext,
} from "../../../src/modules/work-orders/factory";
import { toHttpErrorResponse } from "./_http";

export async function handleGetWorkOrders(
  req: NextRequest,
  injectedCtx?: WorkOrderContext,
) {
  try {
    const { repo, service } = injectedCtx ?? createWorkOrderContext();
    const user = authenticateBearerToken(
      req.headers.get("authorization"),
      repo,
    );
    const items = service.listWorkOrders(user);
    return NextResponse.json({ items }, { status: 200 });
  } catch (err) {
    return toHttpErrorResponse(err);
  }
}

export async function handlePostWorkOrder(
  req: NextRequest,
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

    const title = typeof body.title === "string" ? body.title : "";
    const description =
      typeof body.description === "string" ? body.description : "";

    const created = service.createWorkOrder(user, { title, description });
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return toHttpErrorResponse(err);
  }
}

export async function GET(req: NextRequest) {
  return handleGetWorkOrders(req);
}

export async function POST(req: NextRequest) {
  return handlePostWorkOrder(req);
}
