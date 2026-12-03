export type ProductType = "DIGITAL" | "PHYSICAL";

export interface ProductCategory {
  id: string;
  name: string;
  description: string | null;
}

export interface ProductStore {
  id: string;
  name: string;
  slug: string;
}

export interface ProductInterface {
  id: string;
  storeId: string;
  categoryId: string;
  store: ProductStore;
  category: ProductCategory;
  name: string;
  description: string;
  priceCents: number;
  productType: ProductType;
  active: boolean;
  filePath?: string | null;
  stock: number | null;
  shippingAvailable: boolean;
  pickupAvailable: boolean;
  shippingFeeCents: number | null;
  pickupInstructions: string | null;
  images: string[];
  salesCount: number;
  averageRating: number | null;
  reviewsCount: number;
  createdAt: string;
}

export interface CategoryInterface extends ProductCategory {
  createdAt: string;
}
