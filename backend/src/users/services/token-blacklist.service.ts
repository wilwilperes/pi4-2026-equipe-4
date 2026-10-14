import { Inject, Injectable } from '@nestjs/common';
import type { Redis } from 'ioredis';
import type { ITokenBlacklist } from '../interfaces/token-blacklist.interface.js';

const BLACKLIST_PREFIX = 'auth:blacklist:';

@Injectable()
export class TokenBlacklistService implements ITokenBlacklist {
  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {}

  async revoke(jti: string, ttlSeconds: number): Promise<void> {
    if (ttlSeconds <= 0) return;
    await this.redis.set(
      `${BLACKLIST_PREFIX}${jti}`,
      '1',
      'EX',
      ttlSeconds,
    );
  }

  async isRevoked(jti: string): Promise<boolean> {
    return (await this.redis.exists(`${BLACKLIST_PREFIX}${jti}`)) === 1;
  }
}
