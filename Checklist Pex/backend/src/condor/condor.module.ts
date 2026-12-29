import { Module } from '@nestjs/common';
import { CondorService } from './condor.service';
import { CondorController } from './condor.controller';

@Module({
  providers: [CondorService],
  controllers: [CondorController],
})
export class CondorModule {}
