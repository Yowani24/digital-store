import { api } from "@/lib/http";
import type {
  AdditionalStoreRequest,
  AdminAdditionalStoreRequest,
  AdminChangeDetails,
  AdminChangeRequest,
  AdminStoreDetails,
  AdminStoreQueueItem,
  CreateStoreInput,
  PublicStore,
  SellerOrder,
  StoreAuditEntry,
  StoreChangeRequest,
  StoreInterface,
  StoreSummary,
} from "./store-interface";
import type { ProductInterface } from "../product/product-interface";

export function getMyStores(): Promise<StoreInterface[]> {
  return api.get<StoreInterface[]>("/stores/mine");
}

export function createStore(input: CreateStoreInput): Promise<StoreInterface> {
  return api.post<StoreInterface>("/stores", input);
}

export function submitStoreForReview(storeId: string): Promise<StoreInterface> {
  return api.post<StoreInterface>(
    `/stores/${encodeURIComponent(storeId)}/submit`,
  );
}

export function activateStore(storeId: string): Promise<StoreInterface> {
  return api.post<StoreInterface>(
    `/stores/${encodeURIComponent(storeId)}/activate`,
  );
}

export function deactivateStore(storeId: string): Promise<StoreInterface> {
  return api.post<StoreInterface>(
    `/stores/${encodeURIComponent(storeId)}/deactivate`,
  );
}

export function requestAdditionalStore(reason: string) {
  return api.post<AdditionalStoreRequest>("/stores/additional-requests", {
    reason,
  });
}

export function getMyAdditionalStoreRequests(): Promise<
  AdditionalStoreRequest[]
> {
  return api.get<AdditionalStoreRequest[]>("/stores/additional-requests");
}

export function getSellerProducts(storeId: string) {
  return api.get<ProductInterface[]>(
    `/stores/${encodeURIComponent(storeId)}/products`,
  );
}

export function getSellerOrders(storeId: string) {
  return api.get<SellerOrder[]>(
    `/stores/${encodeURIComponent(storeId)}/orders`,
  );
}

export function getStoreSummary(storeId: string) {
  return api.get<StoreSummary>(
    `/stores/${encodeURIComponent(storeId)}/summary`,
  );
}

export function requestStoreChanges(
  storeId: string,
  changes: { name?: string; description?: string },
): Promise<StoreInterface> {
  return api.post<StoreInterface>(
    `/stores/${encodeURIComponent(storeId)}/changes`,
    changes,
  );
}

export function getStoreChangeRequests(storeId: string) {
  return api.get<StoreChangeRequest[]>(
    `/stores/${encodeURIComponent(storeId)}/change-requests`,
  );
}

export function getStoreAudit(storeId: string) {
  return api.get<StoreAuditEntry[]>(`/stores/${encodeURIComponent(storeId)}/audit`);
}

export function getAdminStoreReviewQueue() {
  return api.get<AdminStoreQueueItem[]>("/stores/admin/review-queue");
}

export function getAdminAdditionalStoreQueue() {
  return api.get<AdminAdditionalStoreRequest[]>(
    "/stores/admin/additional-store-requests",
  );
}

export function getAdminChangeQueue() {
  return api.get<AdminChangeRequest[]>("/stores/admin/change-requests");
}

export function getAdminChangeDetails(requestId: string) {
  return api.get<AdminChangeDetails>(
    `/stores/admin/change-requests/${encodeURIComponent(requestId)}`,
  );
}

export function getAdminStoreDetails(storeId: string) {
  return api.get<AdminStoreDetails>(
    `/stores/admin/${encodeURIComponent(storeId)}`,
  );
}

export function approveStore(storeId: string) {
  return api.post<StoreInterface>(
    `/stores/admin/${encodeURIComponent(storeId)}/approve`,
  );
}

export function rejectStore(storeId: string, reason: string) {
  return api.post<StoreInterface>(
    `/stores/admin/${encodeURIComponent(storeId)}/reject`,
    { reason },
  );
}

export function suspendStore(storeId: string, reason: string) {
  return api.post<StoreInterface>(
    `/stores/admin/${encodeURIComponent(storeId)}/suspend`,
    { reason },
  );
}

export function reinstateStore(storeId: string) {
  return api.post<StoreInterface>(
    `/stores/admin/${encodeURIComponent(storeId)}/reinstate`,
  );
}

export function reviewAdditionalStoreRequest(
  requestId: string,
  approve: boolean,
  reason: string,
) {
  const action = approve ? "approve" : "reject";
  return api.post<AdditionalStoreRequest>(
    `/stores/admin/additional-store-requests/${encodeURIComponent(requestId)}/${action}`,
    { reason },
  );
}

export function reviewStoreChangeRequest(
  requestId: string,
  approve: boolean,
  reason: string,
) {
  const action = approve ? "approve" : "reject";
  return api.post<{ id: string; status: string }>(
    `/stores/admin/change-requests/${encodeURIComponent(requestId)}/${action}`,
    { reason },
  );
}

export function getPublicStore(slug: string): Promise<PublicStore> {
  return api.get<PublicStore>(
    `/stores/public/${encodeURIComponent(slug)}`,
  );
}

export function getPublicStoreProducts(slug: string) {
  return api.get<ProductInterface[]>(
    `/stores/public/${encodeURIComponent(slug)}/products`,
  );
}
