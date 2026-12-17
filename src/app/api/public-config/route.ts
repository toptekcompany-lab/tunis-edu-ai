import { NextResponse } from "next/server";
import { getPublicPlatformConfigServer } from "@/lib/adminConfigStore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getPublicPlatformConfigServer();
    return NextResponse.json(config, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    console.error("[/api/public-config] error:", err);
    return NextResponse.json(
      { error: "تعذر تحميل إعدادات المنصة العامة" },
      { status: 500 }
    );
  }
}
