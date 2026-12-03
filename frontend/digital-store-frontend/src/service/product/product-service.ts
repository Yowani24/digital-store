import { api } from "@/lib/http";
import type {
  CategoryInterface,
  ProductInterface,
  ProductType,
} from "./product-interface";

export interface CreateProductInput {
  storeId: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  productType: ProductType;
  filePath: string | null;
  stock: number | null;
  shippingAvailable: boolean;
  pickupAvailable: boolean;
  shippingFeeCents: number | null;
  pickupInstructions: string | null;
  active: boolean;
  images: File[];
}

export async function createProduct(
  input: CreateProductInput,
): Promise<ProductInterface> {
  const body = new FormData();

  for (const [key, value] of Object.entries(input)) {
    if (key !== "images" && value !== null && value !== undefined) {
      body.append(key, String(value));
    }
  }
  input.images.forEach((image) => body.append("images", image, image.name));

  return await api.postFormData<ProductInterface>("/product", body);
}

export async function getProducts(): Promise<ProductInterface[]> {
  return api.get<ProductInterface[]>("/product");
}

export async function getProductById(
  id: string,
): Promise<ProductInterface | null> {
  return await api.get<ProductInterface>(`/product/${id}`);
}

export async function deleteProduct(id: string): Promise<void> {
  await api.delete<void>(`/product/${id}`);
}

export function getRelatedProducts(
  id: string,
  limit = 6,
): Promise<ProductInterface[]> {
  return api.get<ProductInterface[]>(
    `/product/${encodeURIComponent(id)}/related?limit=${limit}`,
  );
}

export function getBestSellingProducts(limit = 10) {
  return api.get<ProductInterface[]>(`/product/analytics/best-selling?limit=${limit}`);
}

export function getTopRatedProducts(limit = 10) {
  return api.get<ProductInterface[]>(`/product/analytics/top-rated?limit=${limit}`);
}

export function getCategories(): Promise<CategoryInterface[]> {
  return api.get<CategoryInterface[]>("/categories");
}

export function createCategory(input: {
  name: string;
  description?: string;
}): Promise<CategoryInterface> {
  return api.post<CategoryInterface>("/categories", input);
}
