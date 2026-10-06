import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const port = Number(configService.get('REDIS_PORT', 6379));
        const client = new Redis({
          host: configService.get<string>('REDIS_HOST', 'localhost'),
          port: Number.isFinite(port) ? port : 6379,
          maxRetriesPerRequest: null,
          enableOfflineQueue: true,
          retryStrategy: (times) => Math.min(times * 100, 3000),
        });
        client.on('error', () => undefined);
        return client;
      },
    },
  ],
  exports: ['REDIS_CLIENT'],
})
export class RedisModule {}
