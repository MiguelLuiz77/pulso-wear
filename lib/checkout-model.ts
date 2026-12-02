import { products } from "@/data/products";

export type CartLine = { productId: string; modelIndex: number; quantity: number; size: string; color?: string };
export type CouponCode = "pulso5" | "influ10";
export type ShippingQuote = { id: string; name: string; company?: string; price: number; deliveryDays?: number; mode: "live" | "demo" };
export type ShippingResult = { mode: "live" | "demo"; quotes: ShippingQuote[]; message?: string };

export const isCouponCode = (value: string): value is CouponCode => value === "pulso5" || value === "influ10";

export function parseCartLines(value: unknown): CartLine[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 40) return null;
  const parsed: CartLine[] = [];
  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object") return null;
    const line = candidate as Record<string, unknown>;
    const product = products.find((item) => item.id === line.productId);
    if (!product || product.availability === "coming-soon") return null;
    if (!Number.isInteger(line.modelIndex) || Number(line.modelIndex) < 0 || Number(line.modelIndex) >= (product.images?.length ?? 0)) return null;
    if (!Number.isInteger(line.quantity) || Number(line.quantity) < 1 || Number(line.quantity) > 50) return null;
    if (typeof line.size !== "string" || !(product.sizes ?? ["P", "M", "G"]).includes(line.size)) return null;
    const model = product.models?.[Number(line.modelIndex)];
    const color = typeof line.color === "string" ? line.color : undefined;
    if (model?.colors.length && (!color || !model.colors.some((option) => option.name === color))) return null;
    if (!model?.colors.length && color) return null;
    parsed.push({ productId: product.id, modelIndex: Number(line.modelIndex), quantity: Number(line.quantity), size: line.size, ...(color ? { color } : {}) });
  }
  return parsed;
}

export function calculateCart(lines: CartLine[], coupon?: string | null) {
  const pieces = lines.reduce((sum, line) => sum + line.quantity, 0);
  const originalSubtotalCents = lines.reduce((sum, line) => sum + Math.round(products.find((item) => item.id === line.productId)!.price * 100) * line.quantity, 0);
  const wholesaleSavingsCents = pieces >= 4 ? lines.reduce((sum, line) => {
    const priceCents = Math.round(products.find((item) => item.id === line.productId)!.price * 100);
    return sum + Math.min(500, priceCents) * line.quantity;
  }, 0) : 0;
  const subtotalCents = originalSubtotalCents - wholesaleSavingsCents;
  const couponPercent = coupon === "pulso5" ? 5 : coupon === "influ10" ? 10 : 0;
  const couponDiscountCents = couponPercent ? lines.reduce((sum, line) => {
    const priceCents = Math.round(products.find((item) => item.id === line.productId)!.price * 100);
    const discountedUnitCents = priceCents - (pieces >= 4 ? Math.min(500, priceCents) : 0);
    return sum + Math.round(discountedUnitCents * couponPercent / 100) * line.quantity;
  }, 0) : 0;
  return { pieces, originalSubtotalCents, wholesaleSavingsCents, couponDiscountCents, subtotalCents, totalCents: Math.max(0, subtotalCents - couponDiscountCents) };
}
