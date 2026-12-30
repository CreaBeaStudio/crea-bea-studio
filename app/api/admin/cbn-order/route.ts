// Save as app/api/admin/cbn-order/route.ts (crea-bea-studio)
import { NextRequest, NextResponse } from "next/server";
import { getStorageClient } from "@/lib/gcs";

export const runtime = "nodejs";

const BUCKET = process.env.GCS_ORDERS_BUCKET || "crea-bea-pbn-orders";

export async function GET(req: NextRequest) {
  const expected = process.env.ADMIN_SECRET;
  if (!expected || req.headers.get("x-admin-key") !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = (req.nextUrl.searchParams.get("order") ?? "").trim();
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return NextResponse.json({ error: "That is not an order number" }, { status: 400 });

  try {
    const bucket = getStorageClient().bucket(BUCKET);
    const readJson = async (name: string) => {
      const file = bucket.file(`orders/${id}/${name}`);
      const [exists] = await file.exists();
      if (!exists) return null;
      const [raw] = await file.download();
      return JSON.parse(raw.toString("utf-8"));
    };

    const order = await readJson("order.json");
    if (!order) return NextResponse.json({ error: "No order with that number (it may have been deleted)" }, { status: 404 });

    const done = await readJson("fulfillment.json");
    const paths = done
      ? [["outline", done.outlinePdfPath], ["preview guide", done.previewGuidePdfPath], ["full guide", done.fullGuidePdfPath]].filter(([, p]) => p)
      : [];
    const files = await Promise.all(
      paths.map(async ([name, path]) => {
        const [url] = await bucket.file(path).getSignedUrl({ action: "read", expires: Date.now() + 60 * 60 * 1000 });
        return { name, url };
      }),
    );
    return NextResponse.json({ order, files });
  } catch (e) {
    console.error("Admin CbN order lookup failed:", e);
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
}
