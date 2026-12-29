import { Module } from '@nestjs/common';
import { RedbullService } from './redbull.service';
import { RedbullController } from './redbull.controller';

@Module({
  providers: [RedbullService],
  controllers: [RedbullController],
})
export class RedbullModule {}
