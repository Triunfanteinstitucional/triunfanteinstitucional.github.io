import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { gravarGeo } from '../checklist/geo';
import { CreateScSubmissaoDto } from './dto/create-sc-submissao.dto';
import { contarPorDia } from '../checklist/por-dia';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';
import { SC_CANAIS, SC_SECTIONS } from './sc.canais';

@Injectable()
export class ScService {
  constructor(private readonly prisma: PrismaService) {}

  canais() {
    return { canais: SC_CANAIS, sections: SC_SECTIONS };
  }

  async submit(dto: CreateScSubmissaoDto) {
    const produtos = SC_CANAIS[dto.canal];
    if (!produtos)
      throw new NotFoundException(`Canal "${dto.canal}" não encontrado`);

    const submissao = await this.prisma.submissoes.create({
      data: {
        marca: 'sc',
        industria: 'sc',
        canal: dto.canal,
        filial: dto.filial,
        cliente: dto.cliente,
        colaborador: dto.colaborador,
        data_visita: new Date(dto.dataVisita),
        data_envio: new Date(),
      },
    });

    await gravarGeo(this.prisma, submissao.id, dto);

    const itens: Prisma.itens_presencaCreateManyInput[] = produtos
      .filter((nome) => dto.presencas[nome] !== undefined)
      .map((nome) => ({
        submissao_id: submissao.id,
        item: nome,
        secao: dto.canal,
        presente: String(dto.presencas[nome]),
      }));
    if (itens.length)
      await this.prisma.itens_presenca.createMany({ data: itens });

    if (dto.sections?.length) {
      await this.prisma.respostas_questionario.createMany({
        data: dto.sections.map((s, idx) => {
          const def = SC_SECTIONS.find((d) => d.key === s.key);
          return {
            submissao_id: submissao.id,
            pergunta_id: idx + 1,
            pergunta_texto: `${s.key} — ${def?.pergunta ?? ''}`,
            resposta: s.resposta,
          };
        }),
      });
    }

    return { success: true, id: submissao.id };
  }

  private montarWhere(
    filtros: FiltrosSubmissaoDto,
  ): Prisma.submissoesWhereInput {
    const where: Prisma.submissoesWhereInput = { industria: 'sc' };
    if (filtros.canal) where.canal = filtros.canal;
    if (filtros.filial) where.filial = filtros.filial;
    if (filtros.colaborador)
      where.colaborador = { contains: filtros.colaborador, mode: 'insensitive' };
    if (filtros.dataInicio || filtros.dataFim) {
      where.data_visita = {};
      if (filtros.dataInicio)
        where.data_visita.gte = new Date(filtros.dataInicio);
      if (filtros.dataFim) where.data_visita.lte = new Date(filtros.dataFim);
    }
    return where;
  }

  async dashboard(filtros: FiltrosSubmissaoDto) {
    const submissoes = await this.prisma.submissoes.findMany({
      where: this.montarWhere(filtros),
      orderBy: [{ data_visita: 'desc' }, { criado_em: 'desc' }],
    });
    if (submissoes.length === 0) {
      return {
        kpis: null,
        porDia: [],
        mixPorCanal: [],
        oportunidades: [],
        ranking: [],
      };
    }

    const ids = submissoes.map((s) => s.id);
    const itens = await this.prisma.itens_presenca.findMany({
      where: { submissao_id: { in: ids } },
    });

    const itensPorSub = new Map<number, typeof itens>();
    for (const i of itens) {
      const lista = itensPorSub.get(i.submissao_id) ?? [];
      lista.push(i);
      itensPorSub.set(i.submissao_id, lista);
    }

    const comPct = submissoes.map((s) => {
      const lista = itensPorSub.get(s.id) ?? [];
      const presentes = lista.filter((i) => i.presente === 'true').length;
      const pct =
        lista.length === 0
          ? null
          : Math.round((presentes / lista.length) * 100);
      return { ...s, itens: lista, pct, presentes, total: lista.length };
    });

    const totalLojas = new Set(submissoes.map((s) => s.cliente)).size;
    const totalItens = comPct.reduce((acc, s) => acc + s.total, 0);
    const totalPresentes = comPct.reduce((acc, s) => acc + s.presentes, 0);
    const pctItens =
      totalItens === 0 ? null : Math.round((totalPresentes / totalItens) * 100);

    const porCanal = new Map<
      string,
      { total: number; presentes: number; itens: number }
    >();
    for (const s of comPct) {
      const acc = porCanal.get(s.canal) ?? { total: 0, presentes: 0, itens: 0 };
      acc.total++;
      acc.presentes += s.presentes;
      acc.itens += s.total;
      porCanal.set(s.canal, acc);
    }
    const mixPorCanal = [...porCanal.entries()]
      .map(([canal, d]) => ({
        canal,
        totalVisitas: d.total,
        pctConformidade:
          d.itens === 0 ? 0 : Math.round((d.presentes / d.itens) * 100),
      }))
      .sort((a, b) => b.pctConformidade - a.pctConformidade);

    const ultimaPorLoja = new Map<string, (typeof comPct)[number]>();
    for (const s of comPct) {
      const atual = ultimaPorLoja.get(s.cliente);
      if (!atual || s.data_visita > atual.data_visita)
        ultimaPorLoja.set(s.cliente, s);
    }

    const oportunidades = [...ultimaPorLoja.values()]
      .sort((a, b) => b.data_visita.getTime() - a.data_visita.getTime())
      .map((s) => ({
        cliente: s.cliente,
        filial: s.filial,
        canal: s.canal,
        colaborador: s.colaborador,
        dataVisita: s.data_visita,
        pct: s.pct,
        ausentes: s.itens
          .filter((i) => i.presente === 'false')
          .map((i) => i.item),
      }));

    const ranking = [...ultimaPorLoja.values()]
      .sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1))
      .map((s) => ({
        cliente: s.cliente,
        filial: s.filial,
        canal: s.canal,
        pct: s.pct,
        presentes: s.presentes,
        total: s.total,
      }));

    return {
      kpis: {
        totalLojas,
        totalVisitas: submissoes.length,
        pctItensPresentes: pctItens,
        canaisAtivos: porCanal.size,
      },
      porDia: contarPorDia(submissoes),
      mixPorCanal,
      oportunidades,
      ranking,
    };
  }
}
