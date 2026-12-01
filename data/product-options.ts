export type ProductColor = { name: string; hex: string };
export type ProductModel = { name: string; colors: ProductColor[] };

const color = (name: string, hex: string): ProductColor => ({ name, hex });

export const productModels: Record<string, ProductModel[]> = {
  "camiseta-suedini": [
    {
      name: "Suedini Tommy",
      colors: [
        color("Branco", "#f5f4f0"), color("Creme", "#e6d2b2"), color("Azul bebê", "#a9d9ed"),
        color("Azul marinho", "#1e2c45"), color("Preto", "#171717"), color("Rosa escuro", "#c2185b"),
        color("Marsala", "#762d43"),
      ],
    },
    {
      name: "Suedini Empório",
      colors: [
        color("Cinza", "#898987"), color("Preto", "#171717"), color("Branca", "#f5f4f0"),
        color("Creme", "#e6d2b2"), color("Verde água", "#76b8ad"), color("Verde militar", "#596b3d"),
        color("Vermelho", "#d32136"), color("Marsala", "#762d43"),
      ],
    },
    {
      name: "Suedini Boss Porsche",
      colors: [
        color("Marsala", "#762d43"), color("Verde militar", "#596b3d"), color("Branco", "#f5f4f0"),
        color("Preto", "#171717"), color("Creme", "#e6d2b2"), color("Azul marinho", "#1e2c45"),
      ],
    },
    {
      name: "Suedini Lacoste estampada",
      colors: [color("Terracota", "#c77750"), color("Preto", "#171717"), color("Vermelho", "#d32136")],
    },
    {
      name: "Suedini Gucci",
      colors: [
        color("Terracota", "#c77750"), color("Cinza", "#898987"),
        color("Preto", "#171717"), color("Branco", "#f5f4f0"),
      ],
    },
    {
      name: "Suedini Diesel discreta (somente o D)",
      colors: [color("Verde", "#347944"), color("Vermelho", "#d32136"), color("Preto", "#171717")],
    },
    {
      name: "Suedini Acostamento",
      colors: [
        color("Branco", "#f5f4f0"), color("Creme", "#e6d2b2"), color("Preto", "#171717"),
        color("Vermelho", "#d32136"), color("Marsala", "#762d43"),
      ],
    },
    {
      name: "Suedini Diesel (emblema quadrado)",
      colors: [color("Vermelho", "#d32136"), color("Branco", "#f5f4f0"), color("Preto", "#171717")],
    },
    {
      name: "Suedini Levi's",
      colors: [color("Preto", "#171717"), color("Branco", "#f5f4f0"), color("Vermelho", "#d32136")],
    },
    {
      name: "Suedini Diesel (letra por letra)",
      colors: [
        color("Preto", "#171717"), color("Branco", "#f5f4f0"), color("Vermelho", "#d32136"),
        color("Marsala", "#762d43"), color("Creme", "#e6d2b2"), color("Amarelo", "#f1c744"),
      ],
    },
  ],
};
