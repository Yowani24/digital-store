import { ProductInterface } from "@/service/product/product-interface";

export const PRODUCT_CATEGORIES = [
  "E-books",
  "Templates",
  "Cursos",
  "Assets",
  "Acesso digital",
  "Produtos físicos",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export function getProductCategory(product: ProductInterface): ProductCategory {
  if (product.productType === "PHYSICAL") return "Produtos físicos";

  const content = `${product.name} ${product.description}`.toLowerCase();

  if (content.includes("template") || content.includes("planilha")) {
    return "Templates";
  }
  if (content.includes("curso") || content.includes("aula")) {
    return "Cursos";
  }
  if (
    content.includes("asset") ||
    content.includes("ícone") ||
    content.includes("icone") ||
    content.includes("vetor") ||
    content.includes("svg")
  ) {
    return "Assets";
  }
  if (content.includes("acesso") || content.includes("cartão")) {
    return "Acesso digital";
  }
  return "E-books";
}

export function getProductFormat(filePath: string | null): string | null {
  if (!filePath) return null;

  const extension = filePath.match(/\.([a-z0-9]+)(?:$|[?#])/i)?.[1]?.toLowerCase();

  if (!extension) return null;
  if (extension === "fig" || extension === "figma") return "Figma";
  if (["mp4", "mov", "webm", "m4v"].includes(extension)) return "Vídeo";
  return extension.toUpperCase();
}

export function getPaidSalesCount(product: ProductInterface): number {
  return (
    product.orders?.filter((order) => order.status === "PAID").length ?? 0
  );
}
