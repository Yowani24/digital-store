import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { StoreDataCryptoService } from '../store/store-data-crypto.service';
import type { ShippingAddressDto } from './dto/shipping-address.dto';

export type ShippingAddress = Omit<ShippingAddressDto, 'complement'> & {
  complement?: string;
};

export interface AuthenticatedProfileInput {
  authId: string;
  name: string;
  email: string;
  emailConfirmedAt: Date;
  avatarUrl: string | null;
  providers: string[];
}

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: StoreDataCryptoService,
  ) {}

  async getShippingAddress(userId: string): Promise<ShippingAddress | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { shippingAddressEncrypted: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user.shippingAddressEncrypted
      ? this.crypto.decrypt<ShippingAddress>(user.shippingAddressEncrypted)
      : null;
  }

  async saveShippingAddress(
    userId: string,
    address: ShippingAddress,
  ): Promise<ShippingAddress> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        shippingAddressEncrypted: this.crypto.encrypt(address),
      },
      select: { id: true },
    });
    return address;
  }

  async syncAuthenticatedProfile(input: AuthenticatedProfileInput) {
    const email = input.email.trim().toLowerCase();
    const profileData = {
      name: input.name.trim() || email.split('@')[0],
      email,
      emailConfirmedAt: input.emailConfirmedAt,
      avatarUrl: input.avatarUrl,
      providers: [...new Set(input.providers)],
    };

    const existingAuthProfile = await this.prisma.user.findUnique({
      where: { authId: input.authId },
    });
    if (existingAuthProfile) {
      return this.prisma.user.update({
        where: { id: existingAuthProfile.id },
        data: profileData,
      });
    }

    const existingEmailProfile = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingEmailProfile) {
      if (
        existingEmailProfile.authId &&
        existingEmailProfile.authId !== input.authId
      ) {
        throw new ConflictException(
          'This email is already linked to another account',
        );
      }
      return this.prisma.user.update({
        where: { id: existingEmailProfile.id },
        data: { ...profileData, authId: input.authId },
      });
    }

    try {
      return await this.prisma.user.create({
        data: {
          ...profileData,
          authId: input.authId,
          role: UserRole.USUARIO,
        },
      });
    } catch (error) {
      if ((error as { code?: string }).code !== 'P2002') throw error;

      const concurrentProfile = await this.prisma.user.findUnique({
        where: { authId: input.authId },
      });
      if (
        concurrentProfile?.authId === input.authId &&
        concurrentProfile.email === email
      ) {
        return concurrentProfile;
      }
      throw new ConflictException(
        'This account could not be linked to its profile',
      );
    }
  }
}
