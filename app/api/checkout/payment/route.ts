import { products } from "@/data/products";
import { calculateCart, isCouponCode, parseCartLines } from "@/lib/checkout-model";
import { formatCpf, isValidCpf } from "@/lib/cpf";
import { quoteShipping } from "@/lib/shipping";

type Address = {
  name?: unknown;
  whatsapp?: unknown;
  cpf?: unknown;
  postalCode?: unknown;
  street?: unknown;
  number?: unknown;
  complement?: unknown;
  neighborhood?: unknown;
  city?: unknown;
  state?: unknown;
};

const textField = (value: unknown, max = 120) => typeof value === "string" ? value.trim().slice(0, max) : "";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { lines?: unknown; couponCode?: unknown; shippingServiceId?: unknown; address?: Address };
    const lines = parseCartLines(body.lines);
    const address = body.address ?? {};
    const normalizedAddress = {
      name: textField(address.name, 100),
      whatsapp: textField(address.whatsapp, 24).replace(/\D/g, ""),
      cpf: textField(address.cpf, 20).replace(/\D/g, ""),
      postalCode: textField(address.postalCode, 12).replace(/\D/g, ""),
      street: textField(address.street, 120),
      number: textField(address.number, 20),
      complement: textField(address.complement, 80),
      neighborhood: textField(address.neighborhood, 80),
      city: textField(address.city, 80),
      state: textField(address.state, 2).toUpperCase(),
    };
    if (!lines || !isCouponCode(String(body.couponCode ?? "")) && body.couponCode) {
      return Response.json({ error: "Não foi possível validar os itens ou o cupom." }, { status: 400 });
    }
    if (normalizedAddress.name.length < 2 || normalizedAddress.whatsapp.length < 10 || normalizedAddress.whatsapp.length > 13 || !isValidCpf(normalizedAddress.cpf) ||
      !/^\d{8}$/.test(normalizedAddress.postalCode) || !normalizedAddress.street || !normalizedAddress.number ||
      !normalizedAddress.neighborhood || !normalizedAddress.city || !/^[A-Z]{2}$/.test(normalizedAddress.state)) {
      return Response.json({ error: "Revise seus dados de contato e endereço." }, { status: 400 });
    }

    const couponCode = isCouponCode(String(body.couponCode ?? "")) ? String(body.couponCode) : null;
    const totals = calculateCart(lines, couponCode);
    const shipping = await quoteShipping(normalizedAddress.postalCode, lines);
    const selectedShipping = shipping.quotes.find((quote) => quote.id === body.shippingServiceId);
    if (!selectedShipping) return Response.json({ error: "O frete selecionado não está mais disponível. Calcule novamente." }, { status: 409 });
    if (shipping.mode !== "live" || selectedShipping.mode !== "live") {
      return Response.json({ mode: "demo", message: "A cotação real de frete ainda não está configurada. Nenhum pagamento foi iniciado." });
    }

    const apiKey = process.env.INFINITEPAY_API_KEY?.trim();
    const handle = apiKey ? undefined : process.env.INFINITEPAY_HANDLE?.replace(/^\$/, "").trim();
    if (!handle && !apiKey) {
      return Response.json({ mode: "demo", message: "O checkout InfinitePay ainda não está configurado. Nenhum pagamento foi iniciado." });
    }

    const pieces = lines.map((line) => {
      const product = products.find((item) => item.id === line.productId)!;
      const modelName = product.models?.[line.modelIndex]?.name ?? "Modelo";
      const unitPrice = Math.max(0, Math.round(product.price * 100) - (totals.pieces >= 4 ? Math.min(500, Math.round(product.price * 100)) : 0));
      const percent = couponCode === "pulso5" ? 5 : couponCode === "influ10" ? 10 : 0;
      const discountedUnit = unitPrice - Math.round(unitPrice * percent / 100);
      const cpfLabel = `CPF: ${formatCpf(normalizedAddress.cpf)}`;
      const productDescription = [product.name, modelName, line.color, `Tam. ${line.size}`].filter(Boolean).join(" · ");
      const productDescriptionLimit = 120 - cpfLabel.length - 3;
      return {
        quantity: line.quantity,
        price: discountedUnit,
        description: `${productDescription.slice(0, productDescriptionLimit).trimEnd()} · ${cpfLabel}`,
      };
    });
    const orderNsu = `pulso-${crypto.randomUUID()}`;
    pieces.push({ quantity: 1, price: Math.round(selectedShipping.price * 100), description: `Frete ${selectedShipping.name}` });
    const origin = new URL(request.url).origin;
    const payload = {
      ...(handle ? { handle } : {}),
      items: pieces,
      order_nsu: orderNsu,
      redirect_url: `${origin}/pedido/retorno`,
      customer: {
        name: normalizedAddress.name,
        phone_number: `+55${normalizedAddress.whatsapp.replace(/^55/, "")}`,
      },
      address: {
        cep: normalizedAddress.postalCode,
        street: normalizedAddress.street,
        number: normalizedAddress.number,
        neighborhood: normalizedAddress.neighborhood,
        city: normalizedAddress.city,
        state: normalizedAddress.state,
        ...(normalizedAddress.complement ? { complement: normalizedAddress.complement } : {}),
      },
    };
    const response = await fetch("https://api.checkout.infinitepay.io/links", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(apiKey ? { "X-Api-Key": apiKey } : {}),
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("[checkout] InfinitePay recusou a criação do link.", { status: response.status });
      return Response.json({ error: "A InfinitePay recusou a criação do pagamento. Confira a chave e se o Checkout Integrado está habilitado na mesma conta." }, { status: 502 });
    }

    const result = await response.json() as Record<string, unknown>;
    const checkoutUrl = result.url ?? result.checkout_url ?? result.checkoutUrl ?? result.link;
    if (typeof checkoutUrl !== "string") return Response.json({ error: "A InfinitePay não retornou o link de pagamento." }, { status: 502 });
    const parsedUrl = new URL(checkoutUrl);
    if (parsedUrl.protocol !== "https:" || !(parsedUrl.hostname === "infinitepay.io" || parsedUrl.hostname.endsWith(".infinitepay.io"))) {
      return Response.json({ error: "O link de pagamento retornado não é válido." }, { status: 502 });
    }
    return Response.json({ mode: "live", checkoutUrl }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Não foi possível preparar o pagamento agora. Seus dados não foram salvos." }, { status: 502 });
  }
}
