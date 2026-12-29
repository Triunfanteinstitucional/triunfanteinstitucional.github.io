import { Controller, Get, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { StorageService } from './storage.service';

/** Proxy das fotos do Drive: /api/fotos/:id -> entrega a imagem (mesma origem). */
@Controller('fotos')
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  @Get(':id')
  async foto(@Param('id') id: string, @Res() res: Response) {
    const buffer = await this.storage.getImageBuffer(id);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(buffer);
  }
}
