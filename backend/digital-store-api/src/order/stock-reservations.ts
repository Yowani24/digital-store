import { OrderStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

export const STOCK_RESERVATION_DURATION_MS = 60 * 60 * 1000;

export async function releaseExpiredStockReservations(
  prisma: PrismaService,
  now = new Date(),
): Promise<void> {
  const expiredOrders = await prisma.order.findMany({
    where: {
      status: OrderStatus.PENDING,
      stockReserved: true,
      stockReservedUntil: { lte: now },
    },
    select: { id: true, productId: true },
  });

  for (const order of expiredOrders) {
    await prisma.$transaction(async (transaction) => {
      const released = await transaction.order.updateMany({
        where: {
          id: order.id,
          status: OrderStatus.PENDING,
          stockReserved: true,
          stockReservedUntil: { lte: now },
        },
        data: {
          status: OrderStatus.EXPIRED,
          stockReserved: false,
          stockReservedUntil: null,
        },
      });

      if (released.count === 0) return;

      await transaction.product.update({
        where: { id: order.productId },
        data: { stock: { increment: 1 } },
      });
    });
  }
}
