import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { RedbullService } from './redbull.service';
import { CreateRedbullSubmissaoDto } from './dto/create-redbull-submissao.dto';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';

@Controller('redbull')
export class RedbullController {
  constructor(private readonly redbullService: RedbullService) {}

  @Get('produtos')
  produtos() {
    return this.redbullService.produtos();
  }

  @Post('submissoes')
  submit(@Body() dto: CreateRedbullSubmissaoDto) {
    return this.redbullService.submit(dto);
  }

  @Get('dashboard')
  dashboard(@Query() filtros: FiltrosSubmissaoDto) {
    return this.redbullService.dashboard(filtros);
  }
}
