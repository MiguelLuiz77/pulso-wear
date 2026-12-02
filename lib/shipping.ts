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

function quoteCandidates(payload: unknown): { values: unknown[]; foundList: boolean } {
  const values: unknown[] = [];
  let foundList = false;
  const visit = (value: unknown, depth: number) => {
    if (depth > 8 || !value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      foundList = true;
      for (const item of value) visit(item, depth + 1);
      return;
    }

    const record = value as Record<string, unknown>;
    const hasPrice = Object.hasOwn(record, "price") || Object.hasOwn(record, "custom_price");
    if (hasPrice) {
      values.push(record);
      return;
    }

    for (const nested of Object.values(record)) visit(nested, depth + 1);
  };
  visit(payload, 0);
  return { values, foundList };
}

function numericValue(...values: unknown[]) {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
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
    const { values: rawQuotes, foundList } = quoteCandidates(payload);
    const quotes = rawQuotes.flatMap((candidate, index): ShippingQuote[] => {
      if (!candidate || typeof candidate !== "object") return [];
      const item = candidate as Record<string, unknown>;
      const company = item.company && typeof item.company === "object" ? item.company as Record<string, unknown> : {};
      const price = numericValue(item.custom_price, item.price);
      const range = item.delivery_range && typeof item.delivery_range === "object" ? item.delivery_range as Record<string, unknown> : {};
      const deliveryDays = numericValue(item.custom_delivery_time, item.delivery_time, range.max, range.min);
      if (price === null || price < 0) return [];
      const name = String(item.name ?? item.service_name ?? item.carrier ?? "Frete");
      const companyName = typeof item.company === "string" ? item.company : item.company_name ?? company.name;
      const id = item.id ?? item.service_id ?? item.code ?? `${companyName ?? "melhor-envio"}-${name}-${price}-${index}`;
      return [{ id: String(id), name, ...(companyName ? { company: String(companyName) } : {}), price, ...(deliveryDays !== null && deliveryDays >= 0 ? { deliveryDays } : {}), mode: "live" }];
    });
    if (!quotes.length) {
      if (foundList && !rawQuotes.length) {
        throw new Error("O Melhor Envio não encontrou transportadoras disponíveis para este trajeto. Confira o CEP de origem e a cobertura dos serviços na sua conta.");
      }
      const topLevelKeys = payload && typeof payload === "object" && !Array.isArray(payload) ? Object.keys(payload as Record<string, unknown>) : [];
      const firstItemKeys = rawQuotes[0] && typeof rawQuotes[0] === "object" ? Object.keys(rawQuotes[0] as Record<string, unknown>) : [];
      console.error("[shipping] Resposta de cotação sem valores reconhecíveis.", { topLevelKeys, firstItemKeys, foundList, returnedItems: rawQuotes.length });
      throw new Error(foundList
        ? "O Melhor Envio retornou serviços, mas nenhum preço válido. Confira a embalagem dos produtos e os serviços habilitados na conta."
        : "O Melhor Envio respondeu em um formato que o site não reconheceu. A equipe vai verificar os detalhes da resposta.");
    }
    return { mode: "live", quotes };
  } catch (error) {
    console.error("[shipping] Falha ao consultar a cotação do Melhor Envio.", error);
    if (!allowDemo) throw new Error(error instanceof Error ? error.message : "Não foi possível consultar o Melhor Envio.");
    return fallback("Não foi possível confirmar o valor atualizado do frete. Exibimos uma estimativa demonstrativa; nenhum pagamento será iniciado com esse valor.");
  }
}
