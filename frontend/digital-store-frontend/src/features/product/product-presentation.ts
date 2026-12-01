import { ProductInterface } from "@/service/product/product-interface";

export type ProductCategory = "E-books" | "Templates" | "Cursos" | "Acesso digital";

export function getProductCategory(product: ProductInterface): ProductCategory {
  const content = `${product.name} ${product.description}`.toLowerCase();

  if (content.includes("template") || content.includes("planilha")) {
    return "Templates";
  }
  if (content.includes("curso") || content.includes("aula")) {
    return "Cursos";
  }
  if (content.includes("acesso") || content.includes("cartão")) {
    return "Acesso digital";
  }
  return "E-books";
}

export function getPaidSalesCount(product: ProductInterface): number {
  return (
    product.orders?.filter((order) => order.status === "PAID").length ?? 0
  );
}
