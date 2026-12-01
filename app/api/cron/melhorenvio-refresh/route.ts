import { getMelhorEnvioAccessToken } from "@/lib/melhorenvio-auth";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const token = await getMelhorEnvioAccessToken(7 * 24 * 60 * 60 * 1000);
    return Response.json({ ok: true, connected: Boolean(token) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Melhor Envio token refresh failed" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
