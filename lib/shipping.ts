import { products, type Product } from "@/data/products";
import type { CartLine, ShippingQuote, ShippingResult } from "@/lib/checkout-model";
import { getMelhorEnvioAccessToken } from "@/lib/melhorenvio-auth";

function shippingPackage(product: Product) {
  if (product.categoryId === "bobojacos" || product.categoryId === "moletons") return { width: 30, height: 8, length: 38, weight: 0.65 };
  if (product.categoryId === "calcas-sociais") return { width: 25, height: 5, length: 35, weight: 0.45 };
  return { width: 25, height: 4, length: 35, weight: 0.32 };
}

function demoQuotes(pieces: number, postalCode: string): ShippingQuote[] {
  const base = 18 + (Number(postalCode[0] || 0) % 4) * 2.5 + Math.max(0, pieces - 1) * 2;
  return [
    { id: "demo-economico", name: "Econômico", company: "Simulação de frete", price: Math.round(base * 100) / 100, deliveryDays: 8, mode: "demo" },
    { id: "demo-expresso", name: "Expresso", company: "Simulação de frete", price: Math.round((base + 12) * 100) / 100, deliveryDays: 4, mode: "demo" },
  ];
}

export async function quoteShipping(postalCode: string, lines: CartLine[]): Promise<ShippingResult> {
  const pieces = lines.reduce((sum, line) => sum + line.quantity, 0);
  const fallback = (message: string): ShippingResult => ({ mode: "demo", quotes: demoQuotes(pieces, postalCode), message });
  const allowDemo = process.env.NODE_ENV !== "production";
  const fromPostalCode = process.env.MELHORENVIO_FROM_POSTAL_CODE?.replace(/\D/g, "");
  const contactEmail = process.env.MELHORENVIO_CONTACT_EMAIL;

  try {
    const token = await getMelhorEnvioAccessToken();
    if (!token) {
      if (!allowDemo) throw new Error("A cotação real não está configurada no servidor.");
      return fallback("Estimativa ilustrativa. Configure o Melhor Envio para consultar valores e prazos reais.");
    }
    if (!/^\d{8}$/.test(fromPostalCode ?? "") || !contactEmail) {
      throw new Error("Configure o CEP de origem e o e-mail técnico do Melhor Envio.");
    }

    const requestProducts = lines.map((line) => {
      const product = products.find((item) => item.id === line.productId)!;
      return { id: `${product.id}-${line.modelIndex}-${line.color ?? ""}-${line.size}`, ...shippingPackage(product), insurance_value: product.price, quantity: line.quantity };
    });
    const endpoint = process.env.MELHORENVIO_API_BASE_URL?.replace(/\/$/, "") ?? "https://melhorenvio.com.br";
    const response = await fetch(`${endpoint}/api/v2/me/shipment/calculate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": `PULSO Store (${contactEmail})`,
      },
      body: JSON.stringify({ from: { postal_code: fromPostalCode }, to: { postal_code: postalCode }, products: requestProducts, options: { receipt: false, own_hand: false } }),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`O Melhor Envio recusou a cotação (HTTP ${response.status}).`);

    const payload = await response.json() as unknown;
    const rawQuotes = Array.isArray(payload) ? payload : payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data) ? (payload as { data: unknown[] }).data : [];
    const quotes = rawQuotes.flatMap((candidate): ShippingQuote[] => {
      if (!candidate || typeof candidate !== "object") return [];
      const item = candidate as Record<string, unknown>;
      const company = item.company && typeof item.company === "object" ? item.company as Record<string, unknown> : {};
      const price = Number(item.custom_price ?? item.price);
      const deliveryDays = Number(item.custom_delivery_time ?? item.delivery_time);
      if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(deliveryDays)) return [];
      const name = String(item.name ?? "Frete");
      return [{ id: String(item.id ?? `${name}-${price}`), name, ...(company.name ? { company: String(company.name) } : {}), price, deliveryDays, mode: "live" }];
    });
    if (!quotes.length) throw new Error("O Melhor Envio não retornou opções para este CEP.");
    return { mode: "live", quotes };
  } catch (error) {
    console.error("[shipping] Falha ao consultar a cotação do Melhor Envio.", error);
    if (!allowDemo) throw new Error(error instanceof Error ? error.message : "Não foi possível consultar o Melhor Envio.");
    return fallback("Não foi possível confirmar o valor atualizado do frete. Exibimos uma estimativa demonstrativa; nenhum pagamento será iniciado com esse valor.");
  }
}
