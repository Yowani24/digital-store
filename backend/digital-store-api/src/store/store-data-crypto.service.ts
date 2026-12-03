import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from 'node:crypto';
import { Injectable, InternalServerErrorException } from '@nestjs/common';

@Injectable()
export class StoreDataCryptoService {
  private getKey() {
    const encodedKey = process.env.STORE_DATA_ENCRYPTION_KEY;
    if (!encodedKey) {
      throw new InternalServerErrorException(
        'STORE_DATA_ENCRYPTION_KEY is required for store data',
      );
    }

    if (!/^[A-Za-z0-9+/]{43}=$/.test(encodedKey)) {
      throw new InternalServerErrorException(
        'STORE_DATA_ENCRYPTION_KEY must be a base64-encoded 32-byte key',
      );
    }
    const key = Buffer.from(encodedKey, 'base64');
    if (key.length !== 32 || key.toString('base64') !== encodedKey) {
      throw new InternalServerErrorException(
        'STORE_DATA_ENCRYPTION_KEY must be a base64-encoded 32-byte key',
      );
    }
    return key;
  }

  encrypt(value: unknown) {
    const key = this.getKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const ciphertext = Buffer.concat([
      cipher.update(JSON.stringify(value), 'utf8'),
      cipher.final(),
    ]);
    return [
      'v1',
      iv.toString('base64url'),
      cipher.getAuthTag().toString('base64url'),
      ciphertext.toString('base64url'),
    ].join('.');
  }

  decrypt<T>(value: string): T {
    const [version, ivText, tagText, ciphertextText, ...extra] =
      value.split('.');
    if (
      version !== 'v1' ||
      !ivText ||
      !tagText ||
      !ciphertextText ||
      extra.length
    ) {
      throw new InternalServerErrorException('Invalid encrypted store data');
    }

    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.getKey(),
      Buffer.from(ivText, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(tagText, 'base64url'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(ciphertextText, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
    return JSON.parse(plaintext) as T;
  }

  hashDocument(document: string) {
    return createHmac('sha256', this.getKey())
      .update(`store-document:${document}`)
      .digest('hex');
  }
}
