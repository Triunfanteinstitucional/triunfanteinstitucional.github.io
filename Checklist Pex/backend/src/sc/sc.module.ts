import { Module } from '@nestjs/common';
import { ScService } from './sc.service';
import { ScController } from './sc.controller';

@Module({
  providers: [ScService],
  controllers: [ScController],
})
export class ScModule {}
