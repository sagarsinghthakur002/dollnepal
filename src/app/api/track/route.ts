import { NextResponse } from "next/server";
import { lookupTracking } from "@/lib/tracking";

export const dynamic = "force-dynamic";

/** POST { mode: "order" | "ncm" | "upaya", trackingId: string } */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const { mode, trackingId } = (body && typeof body === "object" ? body : {}) as {
    mode?: unknown;
    trackingId?: unknown;
  };

  const result = await lookupTracking(mode, trackingId);
  return NextResponse.json(result, {
    status: result.ok ? 200 : result.status,
    headers: { "Cache-Control": "no-store" },
  });
}
