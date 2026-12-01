"use client";

import { useEffect, useState } from "react";

type PaymentStatus = "checking" | "paid" | "pending" | "unverified" | "missing";

export default function PaymentReturnPage() {
  const [status, setStatus] = useState<PaymentStatus>("checking");
  const [method, setMethod] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderNsu = params.get("order_nsu") ?? "";
    const transactionNsu = params.get("transaction_nsu") ?? "";
    const slug = params.get("slug") ?? "";
    if (!orderNsu || !transactionNsu || !slug) {
      setStatus("missing");
      return;
    }

    fetch("/api/checkout/payment-status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_nsu: orderNsu, transaction_nsu: transactionNsu, slug }),
    }).then(async (response) => {
      if (!response.ok) throw new Error("status");
      return response.json() as Promise<{ status: PaymentStatus; method?: string }>;
    }).then((result) => {
      setStatus(result.status);
      setMethod(result.method ?? "");
    }).catch(() => setStatus("unverified"));
  }, []);

  const content: Record<PaymentStatus, { title: string; message: string }> = {
    checking: { title: "Verificando pagamento", message: "Estamos consultando o status com a InfinitePay." },
    paid: { title: "Pagamento aprovado", message: "A InfinitePay confirmou o pagamento. Obrigado por comprar na PULSO°." },
    pending: { title: "Pagamento em processamento", message: "A InfinitePay ainda não confirmou este pagamento. Aguarde alguns instantes e confira o comprovante." },
    unverified: { title: "Não foi possível confirmar", message: "Não conseguimos consultar o status agora. Confira a transação na InfinitePay antes de tentar pagar novamente." },
    missing: { title: "Retorno sem dados de pagamento", message: "A página foi aberta sem os dados de confirmação enviados pela InfinitePay." },
  };

  return <main className="payment-return-page">
    <section className="payment-return-card" aria-live="polite">
      <p className="eyebrow">PULSO° · PAGAMENTO</p>
      <div className={`checkout-success-mark ${status === "paid" ? "is-paid" : ""}`}>{status === "checking" ? "…" : status === "paid" ? "✓" : "!"}</div>
      <h1>{content[status].title}</h1>
      <p>{content[status].message}</p>
      {status === "paid" && method ? <span className="payment-method-result">Forma de pagamento: {method === "pix" ? "Pix" : "Cartão"}</span> : null}
      <a className="button button-dark" href="/">VOLTAR À LOJA <span aria-hidden="true">→</span></a>
      <small>O site não guarda os dados do pedido nesta versão.</small>
    </section>
  </main>;
}
