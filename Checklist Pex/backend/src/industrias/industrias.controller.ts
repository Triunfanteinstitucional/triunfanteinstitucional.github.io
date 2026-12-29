import { Controller, Get, Param } from '@nestjs/common';
import { IndustriasService } from './industrias.service';

@Controller('industrias')
export class IndustriasController {
  constructor(private readonly industriasService: IndustriasService) {}

  @Get()
  findAll() {
    return this.industriasService.findAll();
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.industriasService.findOne(slug);
  }
}
