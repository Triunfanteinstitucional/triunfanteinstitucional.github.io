import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class IndustriasService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.industria.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' },
    });
  }

  async findOne(slug: string) {
    const industria = await this.prisma.industria.findUnique({
      where: { id: slug },
      include: {
        produtos: {
          where: { ativo: true },
          orderBy: [{ categoria: 'asc' }, { ordem: 'asc' }],
        },
        canais: { orderBy: { ordem: 'asc' } },
        referenciasVisuais: { orderBy: { ordem: 'asc' } },
      },
    });
    if (!industria)
      throw new NotFoundException(`Indústria "${slug}" não encontrada`);
    return industria;
  }
}
