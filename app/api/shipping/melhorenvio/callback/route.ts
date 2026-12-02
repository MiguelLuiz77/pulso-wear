import { NextRequest, NextResponse } from "next/server";
import { consumeOAuthState, exchangeAuthorizationCode } from "@/lib/melhorenvio-auth";

function resultPage(message: string, status: number) {
  return new NextResponse(
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Melhor Envio · PULSO</title><body style="font:16px system-ui,sans-serif;max-width:36rem;margin:12vh auto;padding:0 1.25rem;color:#171717"><h1>Melhor Envio</h1><p>${message}</p><p>Você pode fechar esta página.</p></body></html>`,
    { status, headers: { "Cache-Control": "no-store", "Content-Type": "text/html; charset=utf-8" } },
  );
}

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;
  if (search.has("error")) return resultPage("A autorização não foi concluída. Nenhum token foi salvo.", 400);

  const code = search.get("code");
  const state = search.get("state");
  if (!code || !state || !await consumeOAuthState(state)) {
    return resultPage("Não foi possível validar a autorização. Inicie a conexão novamente pelo endereço de integração.", 400);
  }

  try {
    await exchangeAuthorizationCode(code);
    return resultPage("Conta conectada. O checkout pode consultar as cotações do Melhor Envio.", 200);
  } catch (error) {
    console.error("[melhorenvio] Falha ao trocar o código OAuth por tokens.", error);
    return resultPage("Não foi possível concluir a conexão. Confira a configuração do aplicativo e tente novamente.", 502);
  }
}
