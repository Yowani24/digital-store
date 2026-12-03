import { api } from "@/lib/http";

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { id: string; name: string };
}

export function getProductReviews(productId: string) {
  return api.get<ProductReview[]>(
    `/product/${encodeURIComponent(productId)}/reviews`,
  );
}

export function createProductReview(
  productId: string,
  review: { rating: number; comment?: string },
) {
  return api.post<ProductReview>(
    `/product/${encodeURIComponent(productId)}/reviews`,
    review,
  );
}
