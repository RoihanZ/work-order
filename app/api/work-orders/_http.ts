// src/app/api/work-orders/_http.ts
import { NextResponse } from "next/server";
import { DomainError } from "../../../src/modules/work-orders/errors";

export function toHttpErrorResponse(err: unknown) {
  if (err instanceof DomainError) {
    switch (err.code) {
      case "UNAUTHENTICATED":
        return NextResponse.json({ error: err.message }, { status: 401 });
      case "FORBIDDEN":
        return NextResponse.json({ error: err.message }, { status: 403 });
      case "NOT_FOUND":
        return NextResponse.json({ error: err.message }, { status: 404 });
      case "BAD_REQUEST":
        return NextResponse.json({ error: err.message }, { status: 400 });
    }
  }

  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
