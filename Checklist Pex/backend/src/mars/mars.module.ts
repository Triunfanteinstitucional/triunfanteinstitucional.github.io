import { Module } from '@nestjs/common';
import { MarsService } from './mars.service';
import { MarsController } from './mars.controller';

@Module({
  providers: [MarsService],
  controllers: [MarsController],
})
export class MarsModule {}
