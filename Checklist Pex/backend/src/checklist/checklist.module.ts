import { Module } from '@nestjs/common';
import { ChecklistService } from './checklist.service';
import { ChecklistController } from './checklist.controller';
import { IndustriasModule } from '../industrias/industrias.module';

@Module({
  imports: [IndustriasModule],
  providers: [ChecklistService],
  controllers: [ChecklistController],
})
export class ChecklistModule {}
