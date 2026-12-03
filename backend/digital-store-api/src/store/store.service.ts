import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AdditionalStoreRequestStatus,
  OrderStatus,
  StoreChangeStatus,
  StoreStatus,
} from '../generated/prisma/enums';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StoreDataCryptoService } from './store-data-crypto.service';
import {
  AdditionalStoreRequestDto,
  ChangeStoreDto,
  CreateStoreDto,
  StoreDecisionDto,
  StoreRequestReviewDto,
} from './dto/store.dto';
import {
  createStoreSlug,
  isValidBrazilianDocument,
  normalizeStoreName,
} from './store.validation';

const ADDITIONAL_STORE_GRANT_DAYS = 30;
const MAX_STORES_PER_USER = 3;

@Injectable()
export class StoreService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: StoreDataCryptoService,
  ) {}

  async createDraft(ownerId: string, dto: CreateStoreDto) {
    const normalized = this.prepareApplication(dto);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const owner = await tx.user.findUnique({
          where: { id: ownerId },
          select: { id: true },
        });
        if (!owner) throw new NotFoundException('User not found');
        await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${ownerId} FOR UPDATE`;
        const existingStores = await tx.store.count({ where: { ownerId } });
        if (existingStores >= MAX_STORES_PER_USER) {
          throw new ConflictException('A user may own at most three stores');
        }
        if (existingStores > 0) {
          const grant = await tx.additionalStoreRequest.findFirst({
            where: {
              userId: ownerId,
              status: AdditionalStoreRequestStatus.APPROVED,
              expiresAt: { gt: new Date() },
            },
            select: { id: true },
          });
          if (!grant) {
            throw new ForbiddenException(
              'Approval for an additional store is required',
            );
          }
        }
        const historicalSlug = await tx.storeSlugHistory.findUnique({
          where: { slug: normalized.slug },
          select: { id: true },
        });
        if (historicalSlug) {
          throw new ConflictException('Store URL has been used before');
        }

        const store = await tx.store.create({
          data: {
            ownerId,
            name: dto.name.trim(),
            normalizedName: normalized.name,
            slug: normalized.slug,
            description: dto.description?.trim() || null,
            legalName: dto.legalName.trim(),
            documentHash: this.crypto.hashDocument(normalized.document),
            documentEncrypted: this.crypto.encrypt(normalized.document),
            addressEncrypted: this.crypto.encrypt(dto.address),
            payoutEncrypted: this.crypto.encrypt(dto.payout),
          },
        });
        await this.audit(tx, store.id, ownerId, 'STORE_DRAFT_CREATED');
        return this.toOwnerStore(store);
      });
    } catch (error) {
      this.throwStoreConflict(error);
      throw error;
    }
  }

  async updateDraft(ownerId: string, storeId: string, dto: CreateStoreDto) {
    const store = await this.findOwnedStore(ownerId, storeId);
    if (
      store.status !== StoreStatus.DRAFT &&
      store.status !== StoreStatus.REJECTED
    ) {
      throw new ConflictException(
        'Only draft or rejected stores can be edited directly',
      );
    }

    const normalized = this.prepareApplication(dto);
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const historicalSlug = await tx.storeSlugHistory.findUnique({
          where: { slug: normalized.slug },
          select: { id: true },
        });
        if (historicalSlug) {
          throw new ConflictException('Store URL has been used before');
        }
        const result = await tx.store.update({
          where: { id: storeId },
          data: {
            name: dto.name.trim(),
            normalizedName: normalized.name,
            slug: normalized.slug,
            description: dto.description?.trim() || null,
            legalName: dto.legalName.trim(),
            documentHash: this.crypto.hashDocument(normalized.document),
            documentEncrypted: this.crypto.encrypt(normalized.document),
            addressEncrypted: this.crypto.encrypt(dto.address),
            payoutEncrypted: this.crypto.encrypt(dto.payout),
            rejectionReason: null,
          },
        });
        await this.audit(tx, storeId, ownerId, 'STORE_DRAFT_UPDATED');
        return result;
      });
      return this.toOwnerStore(updated);
    } catch (error) {
      this.throwStoreConflict(error);
      throw error;
    }
  }

  async submit(ownerId: string, storeId: string) {
    const store = await this.findOwnedStore(ownerId, storeId);
    if (
      store.status !== StoreStatus.DRAFT &&
      store.status !== StoreStatus.REJECTED
    ) {
      throw new ConflictException('This store cannot be submitted for review');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.store.update({
        where: { id: storeId },
        data: {
          status: StoreStatus.PENDING_REVIEW,
          rejectionReason: null,
          reviewedAt: null,
          reviewedById: null,
        },
      });
      await this.audit(tx, storeId, ownerId, 'STORE_SUBMITTED');
      return result;
    });
    return this.toOwnerStore(updated);
  }

  async findMine(ownerId: string) {
    const stores = await this.prisma.store.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'asc' },
    });
    return stores.map((store) => this.toOwnerStore(store));
  }

  async getMine(ownerId: string, storeId: string) {
    const store = await this.findOwnedStore(ownerId, storeId);
    return this.toOwnerStore(store);
  }

  async publicStore(slug: string) {
    const store = await this.findPublicStoreBySlug(slug);
    if (!store) throw new NotFoundException('Store not found');
    return store;
  }

  async publicProducts(slug: string) {
    const store = await this.findPublicStoreBySlug(slug);
    if (!store) throw new NotFoundException('Store not found');
    const products = await this.prisma.product.findMany({
      where: { storeId: store.id, active: true },
      include: {
        category: true,
        store: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return (await this.addProductMetrics(products)).map(
      ({ filePath: _filePath, sellerId: _sellerId, ...product }) => product,
    );
  }

  async activate(ownerId: string, storeId: string) {
    const store = await this.findOwnedStore(ownerId, storeId);
    if (store.status !== StoreStatus.APPROVED) {
      throw new ConflictException('Only approved stores can be activated');
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${ownerId} FOR UPDATE`;
      await tx.store.updateMany({
        where: { ownerId, isActive: true },
        data: { isActive: false },
      });
      const active = await tx.store.update({
        where: { id: storeId },
        data: { isActive: true },
      });
      await tx.user.update({
        where: { id: ownerId },
        data: { activeStoreId: storeId },
      });
      await this.audit(tx, storeId, ownerId, 'STORE_ACTIVATED');
      return active;
    });
    return this.toOwnerStore(updated);
  }

  async deactivate(ownerId: string, storeId: string) {
    await this.findOwnedStore(ownerId, storeId);
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.store.update({
        where: { id: storeId },
        data: { isActive: false },
      });
      await tx.user.updateMany({
        where: { id: ownerId, activeStoreId: storeId },
        data: { activeStoreId: null },
      });
      await this.audit(tx, storeId, ownerId, 'STORE_DEACTIVATED');
      return result;
    });
    return this.toOwnerStore(updated);
  }

  async requestAdditionalStore(
    ownerId: string,
    dto: AdditionalStoreRequestDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${ownerId} FOR UPDATE`;
      const count = await tx.store.count({ where: { ownerId } });
      if (count === 0) {
        throw new BadRequestException(
          'Create the first store before requesting another',
        );
      }
      if (count >= MAX_STORES_PER_USER) {
        throw new ConflictException('A user may own at most three stores');
      }
      const pending = await tx.additionalStoreRequest.findFirst({
        where: {
          userId: ownerId,
          status: AdditionalStoreRequestStatus.PENDING,
        },
        select: { id: true },
      });
      if (pending) {
        throw new ConflictException(
          'An additional-store request is already pending',
        );
      }
      return tx.additionalStoreRequest.create({
        data: { userId: ownerId, reason: dto.reason.trim() },
        select: {
          id: true,
          status: true,
          reason: true,
          expiresAt: true,
          createdAt: true,
        },
      });
    });
  }

  myAdditionalStoreRequests(ownerId: string) {
    return this.prisma.additionalStoreRequest.findMany({
      where: { userId: ownerId },
      select: {
        id: true,
        status: true,
        reason: true,
        reviewReason: true,
        expiresAt: true,
        reviewedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async requestChanges(ownerId: string, storeId: string, dto: ChangeStoreDto) {
    const store = await this.findOwnedStore(ownerId, storeId);
    if (store.status !== StoreStatus.APPROVED) {
      throw new ConflictException(
        'Post-approval changes are only available for approved stores',
      );
    }
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    if (Object.keys(changes).length === 0) {
      throw new BadRequestException('At least one change is required');
    }
    if (dto.document) {
      const document = dto.document.replace(/\D/g, '');
      if (!isValidBrazilianDocument(document)) {
        throw new BadRequestException('A valid CPF or CNPJ is required');
      }
      const duplicate = await this.prisma.store.findFirst({
        where: {
          documentHash: this.crypto.hashDocument(document),
          id: { not: storeId },
        },
        select: { id: true },
      });
      if (duplicate) throw new ConflictException('Document is already in use');
      changes.document = document;
    }
    if (dto.name) {
      const normalizedName = normalizeStoreName(dto.name);
      const slug = createStoreSlug(dto.name);
      const [duplicateName, duplicateSlug] = await Promise.all([
        this.prisma.store.findFirst({
          where: { normalizedName, id: { not: storeId } },
          select: { id: true },
        }),
        this.prisma.store.findFirst({
          where: { slug, id: { not: storeId } },
          select: { id: true },
        }),
      ]);
      const historicalSlug = await this.prisma.storeSlugHistory.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (duplicateName || duplicateSlug || historicalSlug) {
        throw new ConflictException('Store name or URL is already in use');
      }
      changes.normalizedName = normalizedName;
      changes.slug = slug;
    }

    const request = await this.prisma.$transaction(async (tx) => {
      const created = await tx.storeChangeRequest.create({
        data: {
          storeId,
          requestedById: ownerId,
          encryptedChanges: this.crypto.encrypt(changes),
        },
        select: { id: true, status: true, createdAt: true },
      });
      await this.audit(tx, storeId, ownerId, 'STORE_CHANGE_REQUESTED', {
        requestId: created.id,
      });
      return created;
    });
    return request;
  }

  async sellerProducts(ownerId: string, storeId: string) {
    await this.findOwnedStore(ownerId, storeId);
    const products = await this.prisma.product.findMany({
      where: { storeId },
      include: {
        category: true,
        store: { select: { id: true, name: true, slug: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return this.addProductMetrics(products);
  }

  async sellerOrders(ownerId: string, storeId: string) {
    await this.findOwnedStore(ownerId, storeId);
    return this.prisma.order.findMany({
      where: { product: { storeId } },
      select: {
        id: true,
        productId: true,
        customerName: true,
        customerEmail: true,
        fulfillmentMethod: true,
        totalCents: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        product: { select: { id: true, name: true, priceCents: true } },
        payments: { select: { status: true, amountCents: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async sellerSummary(ownerId: string, storeId: string) {
    await this.findOwnedStore(ownerId, storeId);
    const [productsCount, ordersCount, paidOrders] = await Promise.all([
      this.prisma.product.count({ where: { storeId } }),
      this.prisma.order.count({ where: { product: { storeId } } }),
      this.prisma.order.findMany({
        where: { product: { storeId }, status: OrderStatus.PAID },
        select: { totalCents: true },
      }),
    ]);
    return {
      productsCount,
      ordersCount,
      salesCount: paidOrders.length,
      revenueCents: paidOrders.reduce(
        (sum, order) => sum + order.totalCents,
        0,
      ),
    };
  }

  async ownerChangeRequests(ownerId: string, storeId: string) {
    await this.findOwnedStore(ownerId, storeId);
    return this.prisma.storeChangeRequest.findMany({
      where: { storeId, requestedById: ownerId },
      select: {
        id: true,
        status: true,
        reviewReason: true,
        reviewedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async adminReviewQueue() {
    return this.prisma.store.findMany({
      where: { status: StoreStatus.PENDING_REVIEW },
      select: {
        id: true,
        name: true,
        slug: true,
        legalName: true,
        status: true,
        createdAt: true,
        owner: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async adminDetails(storeId: string) {
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
    });
    if (!store) throw new NotFoundException('Store not found');
    const isLegacyDataUnavailable =
      store.documentEncrypted === 'legacy-data-unavailable';
    return {
      ...this.toOwnerStore(store),
      document: isLegacyDataUnavailable
        ? null
        : this.crypto.decrypt<string>(store.documentEncrypted),
      address: isLegacyDataUnavailable
        ? null
        : this.crypto.decrypt<unknown>(store.addressEncrypted),
      payout: isLegacyDataUnavailable
        ? null
        : this.crypto.decrypt<unknown>(store.payoutEncrypted),
      legacyDataUnavailable: isLegacyDataUnavailable,
      ownerId: store.ownerId,
    };
  }

  async approveStore(adminId: string, storeId: string) {
    const store = await this.findStore(storeId);
    if (store.status !== StoreStatus.PENDING_REVIEW) {
      throw new ConflictException('Only stores pending review can be approved');
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.store.update({
        where: { id: storeId },
        data: {
          status: StoreStatus.APPROVED,
          rejectionReason: null,
          reviewedById: adminId,
          reviewedAt: new Date(),
          approvedAt: new Date(),
        },
      });
      await this.audit(tx, storeId, adminId, 'STORE_APPROVED');
      return result;
    });
    return this.toOwnerStore(updated);
  }

  async rejectStore(adminId: string, storeId: string, dto: StoreDecisionDto) {
    const reason = dto.reason?.trim();
    if (!reason) {
      throw new BadRequestException('A rejection reason is required');
    }
    const store = await this.findStore(storeId);
    if (store.status !== StoreStatus.PENDING_REVIEW) {
      throw new ConflictException('Only stores pending review can be rejected');
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.store.update({
        where: { id: storeId },
        data: {
          status: StoreStatus.REJECTED,
          isActive: false,
          rejectionReason: reason,
          reviewedById: adminId,
          reviewedAt: new Date(),
        },
      });
      await this.clearActiveStore(tx, store.ownerId, storeId);
      await this.audit(tx, storeId, adminId, 'STORE_REJECTED', {
        reason,
      });
      return result;
    });
    return this.toOwnerStore(updated);
  }

  async suspendStore(adminId: string, storeId: string, dto: StoreDecisionDto) {
    const reason = dto.reason?.trim();
    if (!reason) {
      throw new BadRequestException('A suspension reason is required');
    }
    const store = await this.findStore(storeId);
    if (store.status !== StoreStatus.APPROVED) {
      throw new ConflictException('Only approved stores can be suspended');
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.store.update({
        where: { id: storeId },
        data: {
          status: StoreStatus.SUSPENDED,
          isActive: false,
          rejectionReason: reason,
          reviewedById: adminId,
          reviewedAt: new Date(),
          suspendedAt: new Date(),
        },
      });
      await this.clearActiveStore(tx, store.ownerId, storeId);
      await this.audit(tx, storeId, adminId, 'STORE_SUSPENDED', {
        reason,
      });
      return result;
    });
    return this.toOwnerStore(updated);
  }

  async reinstateStore(adminId: string, storeId: string) {
    const store = await this.findStore(storeId);
    if (store.status !== StoreStatus.SUSPENDED) {
      throw new ConflictException('Only suspended stores can be reinstated');
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.store.update({
        where: { id: storeId },
        data: {
          status: StoreStatus.APPROVED,
          rejectionReason: null,
          suspendedAt: null,
          reviewedById: adminId,
          reviewedAt: new Date(),
        },
      });
      await this.audit(tx, storeId, adminId, 'STORE_REINSTATED');
      return result;
    });
    return this.toOwnerStore(updated);
  }

  async adminRequestsQueue() {
    return this.prisma.additionalStoreRequest.findMany({
      where: { status: AdditionalStoreRequestStatus.PENDING },
      select: {
        id: true,
        userId: true,
        reason: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async decideAdditionalStoreRequest(
    adminId: string,
    requestId: string,
    approve: boolean,
    dto: StoreRequestReviewDto,
  ) {
    const request = await this.prisma.additionalStoreRequest.findUnique({
      where: { id: requestId },
    });
    if (!request)
      throw new NotFoundException('Additional-store request not found');
    if (request.status !== AdditionalStoreRequestStatus.PENDING) {
      throw new ConflictException('This request has already been reviewed');
    }
    if (approve) {
      const count = await this.prisma.store.count({
        where: { ownerId: request.userId },
      });
      if (count >= MAX_STORES_PER_USER) {
        throw new ConflictException(
          'User already owns the maximum number of stores',
        );
      }
    }
    return this.prisma.additionalStoreRequest.update({
      where: { id: requestId },
      data: {
        status: approve
          ? AdditionalStoreRequestStatus.APPROVED
          : AdditionalStoreRequestStatus.REJECTED,
        reviewedById: adminId,
        reviewedAt: new Date(),
        reviewReason: dto.reason.trim(),
        expiresAt: approve
          ? new Date(Date.now() + ADDITIONAL_STORE_GRANT_DAYS * 86_400_000)
          : null,
      },
      select: {
        id: true,
        status: true,
        reason: true,
        expiresAt: true,
        reviewedAt: true,
      },
    });
  }

  async adminChangeQueue() {
    return this.prisma.storeChangeRequest.findMany({
      where: { status: StoreChangeStatus.PENDING },
      select: {
        id: true,
        storeId: true,
        requestedById: true,
        createdAt: true,
        store: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async adminChangeDetails(requestId: string) {
    const request = await this.prisma.storeChangeRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        storeId: true,
        requestedById: true,
        status: true,
        createdAt: true,
        encryptedChanges: true,
      },
    });
    if (!request) throw new NotFoundException('Store change request not found');
    const { encryptedChanges, ...metadata } = request;
    return {
      ...metadata,
      proposedChanges:
        this.crypto.decrypt<Record<string, unknown>>(encryptedChanges),
    };
  }

  async decideStoreChange(
    adminId: string,
    requestId: string,
    approve: boolean,
    dto: StoreRequestReviewDto,
  ) {
    const request = await this.prisma.storeChangeRequest.findUnique({
      where: { id: requestId },
      include: { store: true },
    });
    if (!request) throw new NotFoundException('Store change request not found');
    if (request.status !== StoreChangeStatus.PENDING) {
      throw new ConflictException('This request has already been reviewed');
    }
    if (!approve) {
      await this.prisma.$transaction(async (tx) => {
        await tx.storeChangeRequest.update({
          where: { id: requestId },
          data: {
            status: StoreChangeStatus.REJECTED,
            reviewReason: dto.reason.trim(),
            reviewedById: adminId,
            reviewedAt: new Date(),
          },
        });
        await this.audit(
          tx,
          request.storeId,
          adminId,
          'STORE_CHANGE_REJECTED',
          {
            requestId,
            reason: dto.reason,
          },
        );
      });
      return { id: requestId, status: StoreChangeStatus.REJECTED };
    }

    const changes = this.crypto.decrypt<Record<string, unknown>>(
      request.encryptedChanges,
    );
    const updateData: Record<string, unknown> = {};
    if (typeof changes.name === 'string') {
      updateData.name = changes.name.trim();
      updateData.normalizedName = normalizeStoreName(changes.name);
      updateData.slug = createStoreSlug(changes.name);
    }
    if (typeof changes.description === 'string') {
      updateData.description = changes.description.trim() || null;
    }
    if (typeof changes.legalName === 'string') {
      updateData.legalName = changes.legalName.trim();
    }
    if (typeof changes.document === 'string') {
      const document = changes.document.replace(/\D/g, '');
      if (!isValidBrazilianDocument(document)) {
        throw new BadRequestException('A valid CPF or CNPJ is required');
      }
      updateData.documentHash = this.crypto.hashDocument(document);
      updateData.documentEncrypted = this.crypto.encrypt(document);
    }
    if (changes.address) {
      updateData.addressEncrypted = this.crypto.encrypt(changes.address);
    }
    if (changes.payout) {
      updateData.payoutEncrypted = this.crypto.encrypt(changes.payout);
    }

    try {
      const updatedStore = await this.prisma.$transaction(async (tx) => {
        if (
          typeof updateData.slug === 'string' &&
          updateData.slug !== request.store.slug
        ) {
          await tx.storeSlugHistory.create({
            data: { storeId: request.storeId, slug: request.store.slug },
          });
        }
        const store = await tx.store.update({
          where: { id: request.storeId },
          data: updateData,
        });
        await tx.storeChangeRequest.update({
          where: { id: requestId },
          data: {
            status: StoreChangeStatus.APPROVED,
            reviewReason: dto.reason.trim(),
            reviewedById: adminId,
            reviewedAt: new Date(),
          },
        });
        await this.audit(
          tx,
          request.storeId,
          adminId,
          'STORE_CHANGE_APPROVED',
          {
            requestId,
            changedFields: Object.keys(changes).filter(
              (key) => key !== 'normalizedName' && key !== 'slug',
            ),
          },
        );
        return store;
      });
      return this.toOwnerStore(updatedStore);
    } catch (error) {
      this.throwStoreConflict(error);
      throw error;
    }
  }

  async auditHistory(ownerId: string, storeId: string) {
    await this.findOwnedStore(ownerId, storeId);
    return this.prisma.storeAudit.findMany({
      where: { storeId },
      select: {
        id: true,
        actorId: true,
        action: true,
        details: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private prepareApplication(dto: CreateStoreDto) {
    const document = dto.document.replace(/\D/g, '');
    if (!isValidBrazilianDocument(document)) {
      throw new BadRequestException('A valid CPF or CNPJ is required');
    }
    const normalizedName = normalizeStoreName(dto.name);
    const slug = createStoreSlug(dto.name);
    if (!normalizedName || !slug) {
      throw new BadRequestException(
        'Store name must include letters or numbers',
      );
    }
    return { document, name: normalizedName, slug };
  }

  private async findStore(storeId: string) {
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
    });
    if (!store) throw new NotFoundException('Store not found');
    return store;
  }

  private async findPublicStoreBySlug(slug: string) {
    const selectedFields = {
      id: true,
      name: true,
      slug: true,
      description: true,
      createdAt: true,
    } as const;
    const currentStore = await this.prisma.store.findFirst({
      where: {
        slug,
        status: StoreStatus.APPROVED,
        isActive: true,
      },
      select: selectedFields,
    });
    if (currentStore) return currentStore;

    const historicalSlug = await this.prisma.storeSlugHistory.findUnique({
      where: { slug },
      select: {
        store: {
          select: {
            ...selectedFields,
            status: true,
            isActive: true,
          },
        },
      },
    });
    if (
      !historicalSlug?.store ||
      historicalSlug.store.status !== StoreStatus.APPROVED ||
      !historicalSlug.store.isActive
    ) {
      return null;
    }
    const {
      status: _status,
      isActive: _isActive,
      ...publicStore
    } = historicalSlug.store;
    return publicStore;
  }

  private async findOwnedStore(ownerId: string, storeId: string) {
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
    });
    if (!store || store.ownerId !== ownerId) {
      throw new NotFoundException('Store not found');
    }
    return store;
  }

  private async clearActiveStore(
    tx: Prisma.TransactionClient,
    ownerId: string,
    storeId: string,
  ) {
    await tx.user.updateMany({
      where: { id: ownerId, activeStoreId: storeId },
      data: { activeStoreId: null },
    });
  }

  private async audit(
    tx: Prisma.TransactionClient,
    storeId: string,
    actorId: string,
    action: string,
    details?: Prisma.InputJsonObject,
  ) {
    await tx.storeAudit.create({
      data: { storeId, actorId, action, ...(details ? { details } : {}) },
    });
  }

  private toOwnerStore<
    T extends {
      id: string;
      ownerId: string;
      name: string;
      slug: string;
      description: string | null;
      legalName: string;
      status: StoreStatus;
      isActive: boolean;
      rejectionReason: string | null;
      reviewedAt: Date | null;
      approvedAt: Date | null;
      suspendedAt: Date | null;
      createdAt: Date;
      updatedAt: Date;
    },
  >(store: T) {
    return {
      id: store.id,
      ownerId: store.ownerId,
      name: store.name,
      slug: store.slug,
      description: store.description,
      legalName: store.legalName,
      status: store.status,
      isActive: store.isActive,
      rejectionReason: store.rejectionReason,
      reviewedAt: store.reviewedAt,
      approvedAt: store.approvedAt,
      suspendedAt: store.suspendedAt,
      createdAt: store.createdAt,
      updatedAt: store.updatedAt,
    };
  }

  private async addProductMetrics<T extends { id: string }>(products: T[]) {
    if (products.length === 0) return [];
    const productIds = products.map(({ id }) => id);
    const [sales, ratings] = await Promise.all([
      this.prisma.order.groupBy({
        by: ['productId'],
        where: {
          productId: { in: productIds },
          status: OrderStatus.PAID,
        },
        _count: { productId: true },
      }),
      this.prisma.review.groupBy({
        by: ['productId'],
        where: { productId: { in: productIds } },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);
    const salesByProduct = new Map(
      sales.map(({ productId, _count }) => [productId, _count.productId]),
    );
    const ratingsByProduct = new Map(
      ratings.map(({ productId, _avg, _count }) => [
        productId,
        { averageRating: _avg.rating, reviewsCount: _count.rating },
      ]),
    );
    return products.map((product) => ({
      ...product,
      salesCount: salesByProduct.get(product.id) ?? 0,
      averageRating: ratingsByProduct.get(product.id)?.averageRating ?? null,
      reviewsCount: ratingsByProduct.get(product.id)?.reviewsCount ?? 0,
    }));
  }

  private throwStoreConflict(error: unknown): void {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002'
    ) {
      throw new ConflictException(
        'Store name, URL, or business document is already in use',
      );
    }
  }
}
