import { NextRequest, NextResponse } from "next/server";
import { exchangeAuthorizationCode, getOAuthRedirectUri } from "@/lib/melhorenvio-auth";

const stateCookie = "pulso_me_oauth_state";

function resultPage(message: string, status: number) {
  const response = new NextResponse(
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Melhor Envio · PULSO</title><body style="font:16px system-ui,sans-serif;max-width:36rem;margin:12vh auto;padding:0 1.25rem;color:#171717"><h1>Melhor Envio</h1><p>${message}</p><p>Você pode fechar esta página.</p></body></html>`,
    { status, headers: { "Cache-Control": "no-store", "Content-Type": "text/html; charset=utf-8" } },
  );
  let callbackPath = "/api/shipping/melhorenvio/callback";
  try {
    callbackPath = new URL(getOAuthRedirectUri()).pathname;
  } catch {
    // Clear the known callback cookie path even if configuration is incomplete.
  }
  response.cookies.set(stateCookie, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: callbackPath, maxAge: 0 });
  return response;
}

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;
  if (search.has("error")) return resultPage("A autorização não foi concluída. Nenhum token foi salvo.", 400);

  const code = search.get("code");
  const state = search.get("state");
  const expectedState = request.cookies.get(stateCookie)?.value;
  if (!code || !state || !expectedState || state !== expectedState) {
    return resultPage("Não foi possível validar a autorização. Inicie a conexão novamente pelo endereço de integração.", 400);
  }

  try {
    await exchangeAuthorizationCode(code);
    return resultPage("Conta conectada. O checkout pode consultar as cotações do Melhor Envio.", 200);
  } catch {
    return resultPage("Não foi possível concluir a conexão. Confira a configuração do aplicativo e tente novamente.", 502);
  }
}
