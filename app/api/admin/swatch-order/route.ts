// Save as app/api/admin/swatch-order/route.ts (crea-bea-studio)
import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";
import { getStorageClient, GCS_BUCKET_NAME } from "@/lib/gcs";

export const runtime = "nodejs";

const hash = (s: string) => createHash("sha256").update(s).digest();

export async function GET(req: NextRequest) {
  const expected = process.env.ADMIN_SECRET;
  if (!expected || !timingSafeEqual(hash(req.headers.get("x-admin-key") ?? ""), hash(expected))) {
    return NextResponse.json({ error: "INVALID_KEY" }, { status: 401 });
  }
  const id = (req.nextUrl.searchParams.get("order") ?? "").trim();
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return NextResponse.json({ error: "BAD_ORDER_ID" }, { status: 400 });

  try {
    const bucket = getStorageClient().bucket(GCS_BUCKET_NAME);
    const file = bucket.file(`swatch-orders/${id}/selection.json`);
    const [exists] = await file.exists();
    if (!exists) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    const [raw] = await file.download();
    const [paid] = await bucket.file(`swatch-orders/${id}/paid.json`).exists();
    return NextResponse.json({ selection: JSON.parse(raw.toString("utf-8")), paid });
  } catch (e) {
    console.error("Admin swatch order lookup failed:", e);
    return NextResponse.json({ error: "LOOKUP_FAILED" }, { status: 500 });
  }
}
