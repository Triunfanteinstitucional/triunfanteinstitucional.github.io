import { Module } from '@nestjs/common';
import { IndustriasService } from './industrias.service';
import { IndustriasController } from './industrias.controller';

@Module({
  providers: [IndustriasService],
  controllers: [IndustriasController],
  exports: [IndustriasService],
})
export class IndustriasModule {}
