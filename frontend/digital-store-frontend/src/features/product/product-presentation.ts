import type { ProductInterface } from "@/service/product/product-interface";

export type ProductCategory = string;

export function getProductCategory(product: ProductInterface): ProductCategory {
  return product.category?.name ?? "Sem categoria";
}

export function getProductFormat(filePath?: string | null): string | null {
  if (!filePath) return null;

  const extension = filePath.match(/\.([a-z0-9]+)(?:$|[?#])/i)?.[1]?.toLowerCase();

  if (!extension) return null;
  if (extension === "fig" || extension === "figma") return "Figma";
  if (["mp4", "mov", "webm", "m4v"].includes(extension)) return "Vídeo";
  return extension.toUpperCase();
}

export function getPaidSalesCount(product: ProductInterface): number {
  return product.salesCount ?? 0;
}
