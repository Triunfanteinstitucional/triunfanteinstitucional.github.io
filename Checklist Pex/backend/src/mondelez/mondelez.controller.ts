import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { MondelezService } from './mondelez.service';
import { CreateMondelezSubmissaoDto } from './dto/create-mondelez-submissao.dto';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';

@Controller('mondelez')
export class MondelezController {
  constructor(private readonly mondelezService: MondelezService) {}

  @Get('canais')
  canais(@Query('filial') filial?: string) {
    return this.mondelezService.canais(filial);
  }

  @Post('submissoes')
  submit(@Body() dto: CreateMondelezSubmissaoDto) {
    return this.mondelezService.submit(dto);
  }

  @Get('dashboard')
  dashboard(@Query() filtros: FiltrosSubmissaoDto) {
    return this.mondelezService.dashboard(filtros);
  }
}
