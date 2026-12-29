import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ColgateService } from './colgate.service';
import { CreateColgateSubmissaoDto } from './dto/create-colgate-submissao.dto';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';

@Controller('colgate')
export class ColgateController {
  constructor(private readonly colgateService: ColgateService) {}

  @Get('perguntas')
  perguntas() {
    return this.colgateService.perguntas();
  }

  @Post('submissoes')
  submit(@Body() dto: CreateColgateSubmissaoDto) {
    return this.colgateService.submit(dto);
  }

  @Get('submissoes')
  list(@Query() filtros: FiltrosSubmissaoDto) {
    return this.colgateService.list(filtros);
  }

  @Get('dashboard')
  dashboard(@Query() filtros: FiltrosSubmissaoDto) {
    return this.colgateService.dashboard(filtros);
  }
}
