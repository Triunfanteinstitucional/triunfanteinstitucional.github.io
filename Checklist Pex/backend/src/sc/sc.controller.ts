import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ScService } from './sc.service';
import { CreateScSubmissaoDto } from './dto/create-sc-submissao.dto';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';

@Controller('sc')
export class ScController {
  constructor(private readonly scService: ScService) {}

  @Get('canais')
  canais() {
    return this.scService.canais();
  }

  @Post('submissoes')
  submit(@Body() dto: CreateScSubmissaoDto) {
    return this.scService.submit(dto);
  }

  @Get('dashboard')
  dashboard(@Query() filtros: FiltrosSubmissaoDto) {
    return this.scService.dashboard(filtros);
  }
}
