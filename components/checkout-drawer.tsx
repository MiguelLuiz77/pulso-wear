"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { categories, products } from "@/data/products";
import { formatCpf, isValidCpf } from "@/lib/cpf";
import { type CartLine, type ShippingQuote, type ShippingResult } from "@/lib/checkout-model";

type Address = {
  name: string;
  whatsapp: string;
  cpf: string;
  postalCode: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
};

type Props = {
  cart: CartLine[];
  cartCount: number;
  wholesaleActive: boolean;
  originalSubtotal: number;
  totalSavings: number;
  couponInput: string;
  setCouponInput: (value: string) => void;
  couponMessage: string;
  appliedCouponCode: string | null;
  couponDiscount: number;
  subtotal: number;
  finalTotal: number;
  onClose: () => void;
  onChangeQuantity: (key: string, amount: number) => void;
  onRemoveLine: (key: string) => void;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
  onClearCart: () => void;
  onExplore: () => void;
};

const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
const lineKey = (line: CartLine) => `${line.productId}|${line.modelIndex}|${line.color ?? ""}|${line.size}`;
const blankAddress: Address = { name: "", whatsapp: "", cpf: "", postalCode: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" };

function digits(value: string) { return value.replace(/\D/g, ""); }
function formatPostalCode(value: string) {
  const raw = digits(value).slice(0, 8);
  return raw.length > 5 ? `${raw.slice(0, 5)}-${raw.slice(5)}` : raw;
}
function formatWhatsapp(value: string) {
  let raw = digits(value).slice(0, 13);
  const hasCountry = raw.startsWith("55") && raw.length > 11;
  if (hasCountry) raw = raw.slice(2);
  const area = raw.slice(0, 2);
  const phone = raw.slice(2);
  const formattedPhone = phone.length > 8 ? `${phone.slice(0, 5)}-${phone.slice(5, 9)}` : phone.length > 4 ? `${phone.slice(0, 4)}-${phone.slice(4)}` : phone;
  if (!raw) return "";
  return `${hasCountry ? "+55 " : ""}${area ? `(${area}) ` : ""}${formattedPhone}`;
}

export function CheckoutDrawer(props: Props) {
  const [step, setStep] = useState<"cart" | "address" | "shipping" | "payment" | "complete">("cart");
  const [address, setAddress] = useState<Address>(blankAddress);
  const [shipping, setShipping] = useState<ShippingResult | null>(null);
  const [selectedShippingId, setSelectedShippingId] = useState("");
  const [loadingShipping, setLoadingShipping] = useState(false);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [error, setError] = useState("");
  const selectedQuote = shipping?.quotes.find((quote) => quote.id === selectedShippingId);
  const totalWithShipping = props.finalTotal + (selectedQuote?.price ?? 0);

  const setField = (field: keyof Address, value: string) => setAddress((current) => ({ ...current, [field]: value }));

  const fetchShipping = async (postalCode: string) => {
    setLoadingShipping(true);
    setError("");
    setShipping(null);
    setSelectedShippingId("");
    try {
      const response = await fetch("/api/shipping/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postalCode: digits(postalCode), lines: props.cart }),
      });
      const result = await response.json() as ShippingResult & { error?: string };
      if (!response.ok || !result.quotes?.length) throw new Error(result.error || "Não foi possível calcular o frete.");
      setShipping(result);
      setSelectedShippingId(result.quotes[0].id);
      setStep("shipping");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível calcular o frete.");
      setStep("address");
    } finally {
      setLoadingShipping(false);
    }
  };

  const submitAddress = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const phoneDigits = digits(address.whatsapp);
    if (address.name.trim().length < 2 || (phoneDigits.length !== 10 && phoneDigits.length !== 11 && !(phoneDigits.startsWith("55") && (phoneDigits.length === 12 || phoneDigits.length === 13)))) {
      setError("Informe seu nome e um número de WhatsApp com DDD.");
      return;
    }
    if (!isValidCpf(address.cpf)) {
      setError("Informe um CPF válido.");
      return;
    }
    if (digits(address.postalCode).length !== 8 || !address.street.trim() || !address.number.trim() || !address.neighborhood.trim() || !address.city.trim() || !/^[a-z]{2}$/i.test(address.state.trim())) {
      setError("Preencha o CEP e todos os campos do endereço.");
      return;
    }
    void fetchShipping(address.postalCode);
  };

  const lookupPostalCode = async () => {
    const postalCode = digits(address.postalCode);
    if (postalCode.length !== 8) return;
    try {
      const response = await fetch(`https://viacep.com.br/ws/${postalCode}/json/`);
      if (!response.ok) return;
      const result = await response.json() as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
      if (result.erro) return;
      setAddress((current) => ({
        ...current,
        street: current.street || result.logradouro || "",
        neighborhood: current.neighborhood || result.bairro || "",
        city: current.city || result.localidade || "",
        state: current.state || result.uf || "",
      }));
    } catch { /* O preenchimento automático é opcional. */ }
  };

  const startPayment = async () => {
    if (!selectedQuote) return;
    setLoadingPayment(true);
    setError("");
    try {
      const response = await fetch("/api/checkout/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: props.cart,
          couponCode: props.appliedCouponCode,
          shippingServiceId: selectedQuote.id,
          address: { ...address, postalCode: digits(address.postalCode), whatsapp: digits(address.whatsapp) },
        }),
      });
      const result = await response.json() as { mode?: string; checkoutUrl?: string; message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Não foi possível preparar o pagamento.");
      if (result.mode === "live" && result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      setStep("complete");
      props.onClearCart();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível preparar o pagamento.");
    } finally {
      setLoadingPayment(false);
    }
  };

  const backToCart = () => { setStep("cart"); setError(""); };
  const retryShipping = () => { void fetchShipping(address.postalCode); };

  return <div className="drawer-layer" onMouseDown={(event) => { if (event.target === event.currentTarget) props.onClose(); }}>
    <aside className="cart-drawer checkout-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
      <div className="drawer-head"><div>
        <p className="eyebrow">{step === "cart" ? "SUA SELEÇÃO" : step === "complete" ? "FINALIZAÇÃO" : `ETAPA ${step === "address" ? "1" : step === "shipping" ? "2" : "3"} · ${step === "address" ? "ENTREGA" : step === "shipping" ? "FRETE" : "PAGAMENTO"}`}</p>
        <h2 id="cart-title">{step === "complete" ? "Pedido" : step === "cart" ? <>Carrinho <span>({props.cartCount})</span></> : step === "address" ? "Seus dados" : step === "shipping" ? "Escolha o frete" : "Pagamento"}</h2>
      </div><button className="icon-button" type="button" onClick={props.onClose} aria-label="Fechar carrinho"><span aria-hidden="true">×</span></button></div>

      {step === "complete" ? <div className="checkout-complete">
        <div className="checkout-success-mark">✓</div><p className="eyebrow">FLUXO DE DEMONSTRAÇÃO</p><h3>Checkout pronto.</h3>
        <p>O Melhor Envio ou a InfinitePay ainda não estão configurados neste site. Nenhuma cobrança foi feita e nenhum pedido foi salvo.</p>
        <button className="button button-dark checkout-button" type="button" onClick={props.onClose}>VOLTAR À LOJA</button>
      </div> : null}

      {step === "cart" ? props.cart.length ? <>
        <p className="drawer-demo-note">Finalize a compra aqui: informe WhatsApp e endereço, escolha o frete e siga para o pagamento. Consulte também <Link href="/privacidade">Política de Privacidade</Link> e <Link href="/trocas-e-devolucoes">Trocas e Devoluções</Link>.</p>
        <div className="cart-items">{props.cart.map((line) => {
          const product = products.find((item) => item.id === line.productId);
          if (!product) return null;
          const key = lineKey(line);
          const modelName = product.models?.[line.modelIndex]?.name ?? `Modelo ${String(line.modelIndex + 1).padStart(2, "0")}`;
          const options = [modelName, line.color && `Cor: ${line.color}`, `Tam. ${line.size}`].filter(Boolean).join(" · ");
          const unit = props.wholesaleActive ? Math.max(0, product.price - 5) : product.price;
          const selectedImage = product.images?.[line.modelIndex];
          return <article className="cart-item" key={key}><div className="cart-thumb">{selectedImage ? <Image src={selectedImage} alt={`${product.name}, ${options}`} fill sizes="76px" /> : null}</div><div className="cart-item-info"><p className="eyebrow">{categories.find((category) => category.id === product.categoryId)?.name}</p><h3>{product.name}</h3><p>{options}</p>{props.wholesaleActive ? <del className="cart-original-subtotal">{money(product.price * line.quantity)}</del> : null}<strong>{money(unit * line.quantity)} <small>subtotal</small></strong><p className="cart-unit-price">Unitário: {props.wholesaleActive ? <><del>{money(product.price)}</del> <b>{money(unit)}</b> com desconto</> : money(product.price)}</p><div className="quantity-control"><button type="button" onClick={() => props.onChangeQuantity(key, -1)} aria-label={`Diminuir quantidade de ${product.name}`}><span aria-hidden="true">−</span></button><span>{line.quantity}</span><button type="button" onClick={() => props.onChangeQuantity(key, 1)} aria-label={`Aumentar quantidade de ${product.name}`}><span aria-hidden="true">+</span></button></div></div><button className="remove-item" type="button" onClick={() => props.onRemoveLine(key)} aria-label={`Remover ${product.name}`}><span aria-hidden="true">×</span></button></article>;
        })}</div>
        <p className={`wholesale-status ${props.wholesaleActive ? "is-active" : ""}`}>{props.wholesaleActive ? "Preço de atacado ativado: R$ 5,00 a menos por peça." : "A partir de 4 peças, você economiza R$ 5,00 por unidade."}</p>
        <form className="coupon-form" onSubmit={(event) => { event.preventDefault(); props.onApplyCoupon(); }}>
          <label htmlFor="coupon-code">Cupom de desconto</label>
          <div className="coupon-input-row"><input id="coupon-code" type="text" value={props.couponInput} onChange={(event) => props.setCouponInput(event.target.value)} placeholder="Digite seu cupom" autoComplete="off" autoCapitalize="none" /><button type="submit">Aplicar</button></div>
          {props.couponMessage ? <p className="coupon-message" role="status">{props.couponMessage}</p> : null}
          {props.appliedCouponCode ? <button className="coupon-remove" type="button" onClick={props.onRemoveCoupon}>Remover cupom</button> : null}
        </form>
        <div className="subtotal-row"><span>Subtotal original</span><strong>{money(props.originalSubtotal)}</strong></div>
        <div className="subtotal-row pieces-row"><span>Quantidade</span><strong>{props.cartCount} peça(s)</strong></div>
        <div className="subtotal-row savings-row"><span>Desconto atacado</span><strong>− {money(props.totalSavings)}</strong></div>
        <div className="subtotal-row coupon-savings-row"><span>Desconto do cupom</span><strong>− {money(props.couponDiscount)}</strong></div>
        <div className="subtotal-row final-total"><span>Subtotal</span><strong>{money(props.finalTotal)}</strong></div>
        <button className="button button-dark checkout-button" type="button" onClick={() => { setError(""); setStep("address"); }}>INFORMAR ENTREGA <span aria-hidden="true">→</span></button>
        <button className="continue-button" type="button" onClick={props.onClose}>CONTINUAR EXPLORANDO</button>
      </> : <div className="empty-cart"><div className="empty-bag">◇</div><h3>Seu carrinho está vazio.</h3><p>Escolha uma peça da coleção para adicioná-la ao carrinho.</p><button className="button button-dark" type="button" onClick={props.onExplore}>EXPLORAR COLEÇÃO <span aria-hidden="true">→</span></button></div> : null}

      {step === "address" ? <form className="checkout-step" onSubmit={submitAddress}>
        <p className="checkout-intro">Informe os dados para calcular o frete e preencher o pagamento.</p>
        <div className="checkout-fields">
          <label className="checkout-field checkout-field-wide">Nome completo<input required autoComplete="name" value={address.name} onChange={(event) => setField("name", event.target.value)} placeholder="Como podemos chamar você?" /></label>
          <label className="checkout-field checkout-field-wide">WhatsApp<input required type="tel" inputMode="tel" autoComplete="tel" value={address.whatsapp} onChange={(event) => setField("whatsapp", formatWhatsapp(event.target.value))} placeholder="(00) 00000-0000" /></label>
          <label className="checkout-field checkout-field-wide">CPF<input required type="text" inputMode="numeric" autoComplete="off" maxLength={14} value={address.cpf} onChange={(event) => setField("cpf", formatCpf(event.target.value))} placeholder="000.000.000-00" /><span>Este CPF será incluído na descrição de cada peça no checkout da InfinitePay.</span></label>
          <label className="checkout-field checkout-field-wide">CEP<input required inputMode="numeric" autoComplete="postal-code" value={address.postalCode} onChange={(event) => setField("postalCode", formatPostalCode(event.target.value))} onBlur={lookupPostalCode} placeholder="00000-000" /></label>
          <label className="checkout-field checkout-field-wide">Endereço<input required autoComplete="street-address" value={address.street} onChange={(event) => setField("street", event.target.value)} placeholder="Rua ou avenida" /></label>
          <label className="checkout-field">Número<input required value={address.number} onChange={(event) => setField("number", event.target.value)} placeholder="Número" /></label>
          <label className="checkout-field">Complemento <span>(opcional)</span><input autoComplete="address-line2" value={address.complement} onChange={(event) => setField("complement", event.target.value)} placeholder="Apto, bloco..." /></label>
          <label className="checkout-field checkout-field-wide">Bairro<input required autoComplete="address-level3" value={address.neighborhood} onChange={(event) => setField("neighborhood", event.target.value)} placeholder="Bairro" /></label>
          <label className="checkout-field">Cidade<input required autoComplete="address-level2" value={address.city} onChange={(event) => setField("city", event.target.value)} placeholder="Cidade" /></label>
          <label className="checkout-field">Estado<input required maxLength={2} autoComplete="address-level1" value={address.state} onChange={(event) => setField("state", event.target.value.toUpperCase())} placeholder="UF" /></label>
        </div>
        {error ? <p className="checkout-error" role="alert">{error}</p> : null}
        <p className="checkout-privacy">Seus dados, incluindo o CPF, serão enviados à InfinitePay para preparar o pagamento; o CPF aparecerá na descrição das peças. Consulte a <Link href="/privacidade">Política de Privacidade</Link> e a política de <Link href="/trocas-e-devolucoes">Trocas e Devoluções</Link>.</p>
        <div className="checkout-step-actions"><button className="continue-button" type="button" onClick={backToCart}>VOLTAR AO CARRINHO</button><button className="button button-dark checkout-button" type="submit" disabled={loadingShipping}>{loadingShipping ? "CALCULANDO..." : "CALCULAR FRETE"} <span aria-hidden="true">→</span></button></div>
      </form> : null}

      {step === "shipping" ? <div className="checkout-step">
        <p className="checkout-intro">Entrega para {address.city} · {address.state} · CEP {formatPostalCode(address.postalCode)}</p>
        {shipping?.mode === "demo" ? <p className="shipping-demo-banner">{shipping.message}</p> : null}
        <div className="shipping-options" role="radiogroup" aria-label="Opções de frete">
          {shipping?.quotes.map((quote: ShippingQuote) => <label className={`shipping-option ${selectedShippingId === quote.id ? "is-selected" : ""}`} key={quote.id}>
            <input type="radio" name="shipping" value={quote.id} checked={selectedShippingId === quote.id} onChange={() => setSelectedShippingId(quote.id)} />
            <span className="shipping-option-main"><strong>{quote.name}</strong><small>{quote.company ?? "Melhor Envio"}{quote.deliveryDays !== undefined ? ` · ${quote.deliveryDays} dias úteis` : " · prazo a confirmar"}</small></span><b>{money(quote.price)}</b>
          </label>)}
        </div>
        <div className="subtotal-row"><span>Produtos</span><strong>{money(props.finalTotal)}</strong></div>
        <div className="subtotal-row"><span>Frete</span><strong>{money(selectedQuote?.price ?? 0)}</strong></div>
        <div className="subtotal-row final-total"><span>Total</span><strong>{money(totalWithShipping)}</strong></div>
        {error ? <p className="checkout-error" role="alert">{error}</p> : null}
        <div className="checkout-step-actions"><button className="continue-button" type="button" onClick={() => { setError(""); setStep("address"); }}>VOLTAR AOS DADOS</button><button className="button button-dark checkout-button" type="button" disabled={!selectedQuote} onClick={() => { setError(""); setStep("payment"); }}>ESCOLHER PAGAMENTO <span aria-hidden="true">→</span></button></div>
      </div> : null}

      {step === "payment" ? <div className="checkout-step">
        <p className="checkout-intro">Confira a entrega e escolha uma das formas disponíveis no checkout protegido da InfinitePay.</p>
        <div className="payment-options" aria-label="Formas de pagamento">
          <div className="payment-option"><span className="payment-option-icon">PIX</span><span><strong>Pix</strong><small>Pagamento à vista</small></span><span className="payment-option-check">✓</span></div>
          <div className="payment-option"><span className="payment-option-icon">12×</span><span><strong>Cartão de crédito</strong><small>Parcelamento exibido no checkout</small></span><span className="payment-option-check">✓</span></div>
        </div>
        <p className="payment-provider-note">A InfinitePay abrirá uma página segura para selecionar Pix ou cartão e concluir o pagamento. O checkout de pagamento não pode ser incorporado ao site.</p>
        <div className="checkout-address-summary"><strong>{address.name}</strong><span>WhatsApp {address.whatsapp}</span><span>{address.street}, {address.number}{address.complement ? ` · ${address.complement}` : ""}</span><span>{address.neighborhood} · {address.city}/{address.state} · CEP {formatPostalCode(address.postalCode)}</span><button type="button" onClick={() => { setError(""); setStep("address"); }}>Editar dados</button></div>
        <div className="subtotal-row"><span>Produtos</span><strong>{money(props.finalTotal)}</strong></div>
        <div className="subtotal-row"><span>Frete · {selectedQuote?.name}</span><strong>{money(selectedQuote?.price ?? 0)}</strong></div>
        <div className="subtotal-row final-total"><span>Total a pagar</span><strong>{money(totalWithShipping)}</strong></div>
        {shipping?.mode === "demo" ? <p className="shipping-demo-banner">O frete é simulado. O botão abaixo demonstra o fluxo, sem cobrança.</p> : null}
        {error ? <p className="checkout-error" role="alert">{error}</p> : null}
        <div className="checkout-step-actions"><button className="continue-button" type="button" onClick={() => { setError(""); setStep("shipping"); }}>VOLTAR AO FRETE</button><button className="button button-dark checkout-button" type="button" disabled={loadingPayment} onClick={startPayment}>{loadingPayment ? "PREPARANDO..." : "IR PARA PAGAMENTO"} <span aria-hidden="true">→</span></button></div>
      </div> : null}
    </aside>
  </div>;
}
