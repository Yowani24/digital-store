import type { ProductInterface } from "../product/product-interface";
import type {
  FulfillmentMethod,
  OrderStatus,
} from "../order/order-interface";

export type StoreStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

export interface StoreInterface {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string | null;
  legalName: string;
  status: StoreStatus;
  isActive: boolean;
  rejectionReason: string | null;
  reviewedAt: string | null;
  approvedAt: string | null;
  suspendedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicStore {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;
}

export interface StoreAddress {
  postalCode: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface StorePayout {
  holderName: string;
  keyType: string;
  key: string;
}

export interface CreateStoreInput {
  name: string;
  description?: string;
  legalName: string;
  document: string;
  address: StoreAddress;
  payout: StorePayout;
}

export interface AdditionalStoreRequest {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";
  reason: string;
  reviewReason: string | null;
  expiresAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface SellerOrder {
  id: string;
  productId: string;
  customerName: string;
  customerEmail: string;
  fulfillmentMethod: FulfillmentMethod;
  totalCents: number;
  status: OrderStatus;
  createdAt: string;
  product: Pick<ProductInterface, "id" | "name" | "priceCents">;
  payments: { status: string; amountCents: number }[];
}

export interface StoreSummary {
  productsCount: number;
  ordersCount: number;
  salesCount: number;
  revenueCents: number;
}

export interface StoreChangeRequest {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface StoreAuditEntry {
  id: string;
  actorId: string;
  action: string;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminStoreQueueItem {
  id: string;
  name: string;
  slug: string;
  legalName: string;
  status: StoreStatus;
  createdAt: string;
  owner: { id: string; name: string; email: string };
}

export interface AdminAdditionalStoreRequest {
  id: string;
  userId: string;
  reason: string;
  createdAt: string;
  user: { name: string; email: string };
}

export interface AdminChangeRequest {
  id: string;
  storeId: string;
  requestedById: string;
  createdAt: string;
  store: { name: string; slug: string };
}

export interface AdminChangeDetails {
  id: string;
  storeId: string;
  requestedById: string;
  status: string;
  createdAt: string;
  proposedChanges: Record<string, unknown>;
}

export interface AdminStoreDetails extends StoreInterface {
  document: string | null;
  address: StoreAddress | null;
  payout: StorePayout | null;
  legacyDataUnavailable: boolean;
}
