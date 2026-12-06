// Checks the admin key typed into the Mystery Decoder admin page against
// the ADMIN_SECRET environment variable.
// Save as app/api/admin/verify-key/route.ts (crea-bea-studio).

import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";

export const runtime = "nodejs";

function sameKey(a: string, b: string): boolean {
  // Hash both first so the comparison always sees equal-length input.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export async function POST(req: NextRequest) {
  const expected = process.env.ADMIN_SECRET;
  if (!expected) {
    return NextResponse.json({ error: "ADMIN_KEY_NOT_CONFIGURED" }, { status: 500 });
  }
  const given = req.headers.get("x-admin-key") ?? "";
  if (!sameKey(given, expected)) {
    // Small delay so guessing keys is slow.
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: "INVALID_KEY" }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}