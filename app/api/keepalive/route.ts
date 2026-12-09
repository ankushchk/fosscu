import { NextResponse } from "next/server";
import { getSiteContent, isSupabaseConfigured } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      supabaseConfigured: false,
      message: "Supabase not configured; running on local JSON.",
    });
  }

  const start = Date.now();
  const { source, content } = await getSiteContent();

  // Also perform a lightweight PATCH on `updated_at` so Postgres WAL / PostgREST
  // registers an actual write transaction (prevents Supabase free-tier 7-day pause).
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  ).replace(/\/$/, "");
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";

  let heartbeatWriteOk = false;
  if (url && key && source === "supabase") {
    try {
      const headers: Record<string, string> = {
        apikey: key,
        "Content-Type": "application/json",
      };
      if (key.split(".").length === 3) {
        headers.Authorization = `Bearer ${key}`;
      }
      const patchRes = await fetch(
        `${url}/rest/v1/fossc_site_content?id=eq.primary`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ updated_at: new Date().toISOString() }),
          signal: AbortSignal.timeout(3000),
        }
      );
      heartbeatWriteOk = patchRes.ok;
    } catch {
      heartbeatWriteOk = false;
    }
  }

  const latencyMs = Date.now() - start;

  return NextResponse.json({
    ok: source === "supabase",
    heartbeatWriteOk,
    source,
    latencyMs,
    updatedAt: content.updatedAt || null,
    timestamp: new Date().toISOString(),
  });
}
