/**
 * Proxy same-origin cho provider "magpie" (bản fork vHaGi).
 *
 * Trình duyệt -> POST /api/magpie/v1/chat/completions -> magpie (OpenAI chat-completions).
 * API key + base URL của magpie nằm phía server (env stack), không bao giờ gửi ra client.
 * Stream SSE được pipe thẳng về trình duyệt.
 */
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function magpieEnv() {
  const base = (process.env.MAGPIE_BASE_URL || "").replace(/\/+$/, "");
  const key = process.env.MAGPIE_API_KEY || "";
  const model = process.env.MAGPIE_MODEL || "group/daily";
  const thinking = (process.env.MAGPIE_THINKING || "disabled").toLowerCase();
  return { base, key, model, thinking };
}

export async function POST(req: NextRequest) {
  const { base, key, model, thinking } = magpieEnv();
  if (!base) {
    return NextResponse.json(
      { error: { message: "MAGPIE_BASE_URL chưa cấu hình trên server", type: "config_error" } },
      { status: 500 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { message: "bad json" } }, { status: 400 });
  }

  // Cho chọn group/* từ UI; ngoài group/* thì dùng model của server.
  const asked = typeof body.model === "string" ? body.model : "";
  body.model = asked.startsWith("group/") ? asked : model;
  delete (body as Record<string, unknown>).stream_options;
  if (thinking === "disabled") body.thinking = { type: "disabled" };

  const upstream = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
    signal: req.signal,
  });

  if (!upstream.ok) {
    const text = await upstream.text();
    return new NextResponse(text.slice(0, 1000), {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") || "application/json" },
    });
  }

  const ctype = upstream.headers.get("content-type") || "";
  if (ctype.includes("text/event-stream")) {
    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-cache, no-transform",
        "x-accel-buffering": "no",
      },
    });
  }

  const json = await upstream.text();
  return new NextResponse(json, { status: 200, headers: { "content-type": "application/json" } });
}

export async function GET() {
  // Đủ để một số UI gọi /models; app không bắt buộc.
  const { model } = magpieEnv();
  return NextResponse.json({
    object: "list",
    data: [{ id: model, object: "model", owned_by: "magpie" }],
  });
}
