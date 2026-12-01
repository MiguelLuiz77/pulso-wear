import productCatalog from "./product-catalog.json" with { type: "json" };
import { productImages } from "./product-images";
import { productModels, type ProductModel } from "./product-options";

export type Product = {
  id: string;
  categoryId: string;
  name: string;
  price: number;
  images?: string[];
  models?: ProductModel[];
  sizes?: string[];
  colors?: string[];
  availability?: "coming-soon";
};

type ProductCatalogItem = (typeof productCatalog)[number] & { availability?: "coming-soon" };

export const store = {
  name: "PULSO°",
  whatsapp: "https://wa.me/5512997537258",
  instagram: "https://www.instagram.com/pulso.ofc?xtok=MWNyZ2RvbXNxenllag==",
};

export const categories = [
  { id: "camisas", name: "Camisas", number: "01" },
  { id: "calcas-sociais", name: "Calças sociais", number: "02" },
  { id: "bobojacos", name: "Bobojacos", number: "03" },
  { id: "moletons", name: "Moletons", number: "04" },
];

// O catálogo JSON é a fonte única de preços e tamanhos para o site e o agente.
// As galerias de cada produto continuam definidas em data/product-images.ts.
export const products: Product[] = (productCatalog as ProductCatalogItem[]).map((item) => ({
  id: item.id,
  categoryId: item.categoryId,
  name: item.name,
  price: item.priceCents / 100,
  images: productImages[item.id] ?? [],
  ...(productModels[item.id] ? { models: productModels[item.id] } : {}),
  sizes: item.sizes,
  ...(item.availability === "coming-soon" ? { availability: "coming-soon" as const } : {}),
}));
