export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const orderNsu = typeof body.order_nsu === "string" ? body.order_nsu.slice(0, 100) : "";
    const transactionNsu = typeof body.transaction_nsu === "string" ? body.transaction_nsu.slice(0, 160) : "";
    const slug = typeof body.slug === "string" ? body.slug.slice(0, 120) : "";
    const apiKey = process.env.INFINITEPAY_API_KEY?.trim();
    const handle = apiKey ? undefined : process.env.INFINITEPAY_HANDLE?.replace(/^\$/, "").trim();
    if (!orderNsu || !transactionNsu || !slug || (!handle && !apiKey)) {
      return Response.json({ status: "unverified" }, { status: 400 });
    }

    const response = await fetch("https://api.checkout.infinitepay.io/payment_check", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(apiKey ? { "X-Api-Key": apiKey } : {}),
      },
      body: JSON.stringify({ ...(handle ? { handle } : {}), order_nsu: orderNsu, transaction_nsu: transactionNsu, slug }),
      cache: "no-store",
    });
    if (!response.ok) return Response.json({ status: "unverified" }, { status: 502 });
    const result = await response.json() as { success?: unknown; paid?: unknown; capture_method?: unknown };
    return Response.json({ status: result.success && result.paid ? "paid" : "pending", method: result.capture_method });
  } catch {
    return Response.json({ status: "unverified" }, { status: 502 });
  }
}
