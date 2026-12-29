import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CondorService } from './condor.service';
import { CreateCondorSubmissaoDto } from './dto/create-condor-submissao.dto';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';

@Controller('condor')
export class CondorController {
  constructor(private readonly condorService: CondorService) {}

  @Get('categorias')
  categorias() {
    return this.condorService.categorias();
  }

  @Post('submissoes')
  submit(@Body() dto: CreateCondorSubmissaoDto) {
    return this.condorService.submit(dto);
  }

  @Get('dashboard')
  dashboard(@Query() filtros: FiltrosSubmissaoDto) {
    return this.condorService.dashboard(filtros);
  }
}
