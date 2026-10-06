import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { getBullRedisConnection } from '../bullmq.config.js';

@Module({
  imports: [
    BullModule.forRoot({
      connection: getBullRedisConnection(),
    }),
  ],
  exports: [BullModule],
})
export class BullmqModule {}
