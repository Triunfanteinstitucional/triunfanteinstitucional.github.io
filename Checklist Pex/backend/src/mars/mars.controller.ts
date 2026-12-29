import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { MarsService } from './mars.service';
import { CreateMarsSubmissaoDto } from './dto/create-mars-submissao.dto';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';

@Controller('mars')
export class MarsController {
  constructor(private readonly marsService: MarsService) {}

  @Get('canais')
  canais() {
    return this.marsService.canais();
  }

  @Post('submissoes')
  submit(@Body() dto: CreateMarsSubmissaoDto) {
    return this.marsService.submit(dto);
  }

  @Get('dashboard')
  dashboard(@Query() filtros: FiltrosSubmissaoDto) {
    return this.marsService.dashboard(filtros);
  }
}
