import { api } from "@/lib/http";
import { ProductInterface, ProductType } from "./product-interface";

export interface CreateProductInput {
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
  const all = await api.get<ProductInterface[]>("/product");
  return all.filter((prod) => prod.active);
}

export async function getProductById(
  id: string,
): Promise<ProductInterface | null> {
  return await api.get<ProductInterface>(`/product/${id}`);
}

export async function deleteProduct(id: string): Promise<void> {
  await api.delete<void>(`/product/${id}`);
}
