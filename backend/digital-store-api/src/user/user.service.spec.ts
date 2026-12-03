import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { StoreDataCryptoService } from '../store/store-data-crypto.service';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let userCreate: jest.Mock;
  let userFindUnique: jest.Mock;
  let userUpdate: jest.Mock;
  let crypto: { encrypt: jest.Mock; decrypt: jest.Mock };

  beforeEach(async () => {
    userCreate = jest.fn();
    userFindUnique = jest.fn().mockResolvedValue(null);
    userUpdate = jest.fn();
    crypto = {
      encrypt: jest.fn().mockReturnValue('encrypted-address'),
      decrypt: jest.fn().mockReturnValue({
        postalCode: '12345678',
        street: 'Rua A',
        number: '12',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
      }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: StoreDataCryptoService, useValue: crypto },
        {
          provide: PrismaService,
          useValue: {
            user: {
              create: userCreate,
              findUnique: userFindUnique,
              update: userUpdate,
            },
          },
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('normalizes and creates a profile for a confirmed Supabase identity', async () => {
    await service.syncAuthenticatedProfile({
      authId: 'auth-user-1',
      name: ' Ana ',
      email: ' ANA@example.com ',
      emailConfirmedAt: new Date('2026-12-01T10:00:00.000Z'),
      avatarUrl: null,
      providers: ['email'],
    });

    expect(userCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        authId: 'auth-user-1',
        name: 'Ana',
        email: 'ana@example.com',
        role: 'USUARIO',
        providers: ['email'],
      }),
    });
  });

  it('links an existing local profile by normalized email', async () => {
    userFindUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'legacy-user', authId: null });
    userUpdate.mockResolvedValue({ id: 'legacy-user' });

    await service.syncAuthenticatedProfile({
      authId: 'auth-user-1',
      name: 'Ana',
      email: 'ANA@example.com',
      emailConfirmedAt: new Date('2026-12-01T10:00:00.000Z'),
      avatarUrl: null,
      providers: ['google'],
    });

    expect(userUpdate).toHaveBeenCalledWith({
      where: { id: 'legacy-user' },
      data: expect.objectContaining({
        authId: 'auth-user-1',
        email: 'ana@example.com',
      }),
    });
  });

  it('reports a race that conflicts with another auth identity', async () => {
    userCreate.mockRejectedValue({ code: 'P2002' });
    userFindUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        authId: 'other-auth-user',
        email: 'ana@example.com',
      });

    await expect(
      service.syncAuthenticatedProfile({
        authId: 'auth-user-1',
        name: 'Ana',
        email: 'ana@example.com',
        emailConfirmedAt: new Date('2026-12-01T10:00:00.000Z'),
        avatarUrl: null,
        providers: ['email'],
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('encrypts the active delivery address before storing it', async () => {
    userUpdate.mockResolvedValue({ id: 'user-1' });
    const address = {
      postalCode: '12345678',
      street: 'Rua A',
      number: '12',
      neighborhood: 'Centro',
      city: 'São Paulo',
      state: 'SP',
    };

    await service.saveShippingAddress('user-1', address);

    expect(crypto.encrypt).toHaveBeenCalledWith(address);
    expect(userUpdate).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { shippingAddressEncrypted: 'encrypted-address' },
      select: { id: true },
    });
  });
});
