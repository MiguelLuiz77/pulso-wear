import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { startMelhorEnvioAuthorization } from "@/lib/melhorenvio-auth";

const stateCookie = "pulso_me_oauth_state";

export async function GET() {
  try {
    const state = randomBytes(32).toString("base64url");
    const authorizationUrl = await startMelhorEnvioAuthorization(state);
    const response = NextResponse.redirect(authorizationUrl);
    response.cookies.set(stateCookie, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/shipping/melhorenvio/callback",
      maxAge: 10 * 60,
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return new Response("A integração do Melhor Envio ainda não está configurada no servidor.", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
