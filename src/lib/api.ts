import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ApiError } from "@/lib/auth";

/**
 * Wraps a route handler with consistent error handling.
 * Usage: export const GET = handler(async (req, ctx) => { ... return data })
 */
export function handler<TArgs extends unknown[]>(
  fn: (...args: TArgs) => Promise<unknown>
) {
  return async (...args: TArgs) => {
    try {
      const data = await fn(...args);
      if (data instanceof NextResponse || data instanceof Response) return data;
      return NextResponse.json(data ?? { ok: true });
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      if (error instanceof ZodError) {
        return NextResponse.json(
          { error: "Validation failed", issues: error.flatten().fieldErrors },
          { status: 400 }
        );
      }
      console.error("[api]", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  };
}
