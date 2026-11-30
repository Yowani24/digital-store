import { getProductById, getProducts } from "@/service/product/product-service";
import { queryOptions } from "@tanstack/react-query";

export const fetchProducts = () =>
  queryOptions({ queryKey: ["products"], queryFn: getProducts });

export const fetchProductById = (id: string) =>
  queryOptions({
    queryKey: ["products", id],
    queryFn: () => getProductById(id),
    enabled: !!id,
  });
