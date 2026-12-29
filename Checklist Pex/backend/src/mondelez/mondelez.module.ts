import { Module } from '@nestjs/common';
import { MondelezService } from './mondelez.service';
import { MondelezController } from './mondelez.controller';

@Module({
  providers: [MondelezService],
  controllers: [MondelezController],
})
export class MondelezModule {}
