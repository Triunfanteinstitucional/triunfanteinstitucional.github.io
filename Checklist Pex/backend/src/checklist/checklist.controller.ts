import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ChecklistService } from './checklist.service';
import { StorageService } from '../storage/storage.service';
import { CreateSubmissaoDto } from './dto/create-submissao.dto';
import { FiltrosSubmissaoDto } from './dto/filtros-submissao.dto';

@Controller('industrias/:slug')
export class ChecklistController {
  constructor(
    private readonly checklistService: ChecklistService,
    private readonly storage: StorageService,
  ) {}

  @Post('submissoes')
  submit(@Param('slug') slug: string, @Body() dto: CreateSubmissaoDto) {
    return this.checklistService.submit(slug, dto);
  }

  /** Recebe a foto do checklist e sobe no Drive; retorna { url } (proxy /api/fotos/:id). */
  @Post('upload')
  @UseInterceptors(FileInterceptor('foto', { limits: { fileSize: 15 * 1024 * 1024 } }))
  async upload(
    @Param('slug') slug: string,
    @UploadedFile() foto: { buffer: Buffer; mimetype: string } | undefined,
    @Body('marca') marca?: string,
    @Body('pergunta') pergunta?: string,
  ) {
    if (!foto) throw new BadRequestException('Envie uma imagem no campo "foto".');
    if (!this.storage.isConfigured()) {
      throw new BadRequestException('Armazenamento de fotos não configurado no servidor.');
    }
    const nomeBase = [slug, marca, pergunta].filter(Boolean).join('-');
    const url = await this.storage.uploadImage(foto.buffer, nomeBase);
    return { url };
  }

  @Get('submissoes')
  list(@Param('slug') slug: string, @Query() filtros: FiltrosSubmissaoDto) {
    return this.checklistService.list(slug, filtros);
  }

  @Get('dashboard')
  dashboard(
    @Param('slug') slug: string,
    @Query() filtros: FiltrosSubmissaoDto,
  ) {
    return this.checklistService.dashboard(slug, filtros);
  }

  @Get('canais-estrutura')
  canaisEstrutura(@Param('slug') slug: string) {
    return this.checklistService.canaisEstrutura(slug);
  }
}
