import { parseCartLines } from "@/lib/checkout-model";
import { quoteShipping } from "@/lib/shipping";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { postalCode?: unknown; lines?: unknown };
    const postalCode = typeof body.postalCode === "string" ? body.postalCode.replace(/\D/g, "") : "";
    const lines = parseCartLines(body.lines);
    if (!/^\d{8}$/.test(postalCode) || !lines) {
      return Response.json({ error: "Informe um CEP válido e confira os itens do carrinho." }, { status: 400 });
    }

    const result = await quoteShipping(postalCode, lines);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[shipping] Cotação real indisponível.", error);
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível calcular o frete agora. Tente novamente em instantes." }, { status: 502 });
  }
}
