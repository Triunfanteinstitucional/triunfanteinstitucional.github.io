import { Module } from '@nestjs/common';
import { ColgateService } from './colgate.service';
import { ColgateController } from './colgate.controller';

@Module({
  providers: [ColgateService],
  controllers: [ColgateController],
})
export class ColgateModule {}
