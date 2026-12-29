import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { gravarGeo } from '../checklist/geo';
import { CreateColgateSubmissaoDto } from './dto/create-colgate-submissao.dto';
import { contarPorDia } from '../checklist/por-dia';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';
import { COLGATE_CATEGORIAS, COLGATE_PERGUNTAS } from './colgate.perguntas';

@Injectable()
export class ColgateService {
  constructor(private readonly prisma: PrismaService) {}

  perguntas() {
    return { perguntas: COLGATE_PERGUNTAS, categorias: COLGATE_CATEGORIAS };
  }

  async submit(dto: CreateColgateSubmissaoDto) {
    const submissao = await this.prisma.submissoes.create({
      data: {
        marca: 'colgate',
        industria: 'colgate',
        canal: 'N/A',
        filial: dto.filial,
        cliente: dto.cliente,
        colaborador: dto.colaborador,
        data_visita: new Date(dto.dataVisita),
        data_envio: new Date(),
      },
    });

    await gravarGeo(this.prisma, submissao.id, dto);

    await this.prisma.respostas_questionario.createMany({
      data: dto.respostas.map((r) => ({
        submissao_id: submissao.id,
        pergunta_id: r.perguntaId,
        pergunta_texto: r.perguntaTexto,
        resposta: r.resposta,
      })),
    });

    if (dto.precos?.length) {
      await this.prisma.itens_presenca.createMany({
        data: dto.precos.map((p) => ({
          submissao_id: submissao.id,
          item: p.nome,
          secao: 'preco',
          preco: p.valor,
        })),
      });
    }

    if (dto.pontoExtraQtd || dto.pontoExtraProduto) {
      await this.prisma.itens_presenca.create({
        data: {
          submissao_id: submissao.id,
          item: dto.pontoExtraProduto || 'Ponto Extra',
          secao: 'ponto_extra',
          preco: dto.pontoExtraQtd ?? null,
        },
      });
    }

    return { success: true, id: submissao.id };
  }

  private montarWhere(
    filtros: FiltrosSubmissaoDto,
  ): Prisma.submissoesWhereInput {
    const where: Prisma.submissoesWhereInput = { industria: 'colgate' };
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

  async list(filtros: FiltrosSubmissaoDto) {
    const submissoes = await this.prisma.submissoes.findMany({
      where: this.montarWhere(filtros),
      orderBy: [{ data_visita: 'desc' }, { criado_em: 'desc' }],
    });
    if (submissoes.length === 0) return [];

    const ids = submissoes.map((s) => s.id);
    const [respostas, itens] = await Promise.all([
      this.prisma.respostas_questionario.findMany({
        where: { submissao_id: { in: ids } },
      }),
      this.prisma.itens_presenca.findMany({
        where: { submissao_id: { in: ids } },
      }),
    ]);

    const respostasPorSub = new Map<number, typeof respostas>();
    for (const r of respostas) {
      const lista = respostasPorSub.get(r.submissao_id!) ?? [];
      lista.push(r);
      respostasPorSub.set(r.submissao_id!, lista);
    }
    const itensPorSub = new Map<number, typeof itens>();
    for (const i of itens) {
      const lista = itensPorSub.get(i.submissao_id) ?? [];
      lista.push(i);
      itensPorSub.set(i.submissao_id, lista);
    }

    return submissoes.map((s) => ({
      id: s.id,
      cliente: s.cliente,
      filial: s.filial,
      colaborador: s.colaborador,
      dataVisita: s.data_visita,
      respostas: (respostasPorSub.get(s.id) ?? []).map((r) => ({
        perguntaId: r.pergunta_id,
        texto: r.pergunta_texto,
        resposta: r.resposta,
      })),
      precos: (itensPorSub.get(s.id) ?? [])
        .filter((i) => i.secao === 'preco')
        .map((i) => ({ nome: i.item, valor: i.preco })),
    }));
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
        porCategoria: [],
        porPergunta: [],
        oportunidades: [],
        ranking: [],
        precosMedios: [],
      };
    }

    const ids = submissoes.map((s) => s.id);
    const [respostas, itens] = await Promise.all([
      this.prisma.respostas_questionario.findMany({
        where: { submissao_id: { in: ids } },
      }),
      this.prisma.itens_presenca.findMany({
        where: { submissao_id: { in: ids }, secao: 'preco' },
      }),
    ]);

    const respostasPorSub = new Map<number, typeof respostas>();
    for (const r of respostas) {
      const lista = respostasPorSub.get(r.submissao_id!) ?? [];
      lista.push(r);
      respostasPorSub.set(r.submissao_id!, lista);
    }

    const perguntaCategoria = new Map(
      COLGATE_PERGUNTAS.map((p) => [p.id, p.categoria]),
    );

    // KPIs
    const totalLojas = new Set(submissoes.map((s) => s.cliente)).size;
    const totalVisitas = submissoes.length;
    const totalRespostas = respostas.length;
    const simRespostas = respostas.filter((r) => r.resposta === true).length;
    const pctSimGeral =
      totalRespostas === 0
        ? null
        : Math.round((simRespostas / totalRespostas) * 100);

    // Por categoria
    const porCategoriaAcc = new Map<string, { sim: number; total: number }>();
    for (const r of respostas) {
      const cat = perguntaCategoria.get(r.pergunta_id ?? -1) ?? 'outros';
      const acc = porCategoriaAcc.get(cat) ?? { sim: 0, total: 0 };
      acc.total++;
      if (r.resposta === true) acc.sim++;
      porCategoriaAcc.set(cat, acc);
    }
    const porCategoria = [...porCategoriaAcc.entries()].map(
      ([categoria, d]) => ({
        categoria,
        categoriaLabel:
          COLGATE_CATEGORIAS[categoria as keyof typeof COLGATE_CATEGORIAS] ??
          categoria,
        pct: d.total === 0 ? 0 : Math.round((d.sim / d.total) * 100),
        total: d.total,
      }),
    );

    // Por pergunta
    const porPerguntaAcc = new Map<
      number,
      { sim: number; total: number; texto: string }
    >();
    for (const r of respostas) {
      const acc = porPerguntaAcc.get(r.pergunta_id ?? -1) ?? {
        sim: 0,
        total: 0,
        texto: r.pergunta_texto ?? '',
      };
      acc.total++;
      if (r.resposta === true) acc.sim++;
      porPerguntaAcc.set(r.pergunta_id ?? -1, acc);
    }
    const porPergunta = [...porPerguntaAcc.entries()]
      .map(([perguntaId, d]) => ({
        perguntaId,
        texto: d.texto,
        pct: Math.round((d.sim / d.total) * 100),
        total: d.total,
      }))
      .sort((a, b) => a.pct - b.pct);

    // Última visita por loja → oportunidades + ranking
    const ultimaPorLoja = new Map<string, (typeof submissoes)[number]>();
    for (const s of submissoes) {
      const atual = ultimaPorLoja.get(s.cliente);
      if (!atual || s.data_visita > atual.data_visita)
        ultimaPorLoja.set(s.cliente, s);
    }

    const oportunidades = [...ultimaPorLoja.values()]
      .sort((a, b) => b.data_visita.getTime() - a.data_visita.getTime())
      .map((s) => {
        const resp = respostasPorSub.get(s.id) ?? [];
        const nao = resp.filter((r) => r.resposta === false);
        const porCategoriaLoja = new Map<string, string[]>();
        for (const r of nao) {
          const cat = perguntaCategoria.get(r.pergunta_id ?? -1) ?? 'outros';
          const lista = porCategoriaLoja.get(cat) ?? [];
          lista.push(r.pergunta_texto ?? '');
          porCategoriaLoja.set(cat, lista);
        }
        return {
          cliente: s.cliente,
          filial: s.filial,
          colaborador: s.colaborador,
          dataVisita: s.data_visita,
          totalNao: nao.length,
          pct:
            resp.length === 0
              ? null
              : Math.round(((resp.length - nao.length) / resp.length) * 100),
          porCategoria: [...porCategoriaLoja.entries()].map(
            ([categoria, perguntasList]) => ({
              categoria:
                COLGATE_CATEGORIAS[
                  categoria as keyof typeof COLGATE_CATEGORIAS
                ] ?? categoria,
              perguntas: perguntasList,
            }),
          ),
        };
      });

    const ranking = [...oportunidades].sort(
      (a, b) => (b.pct ?? -1) - (a.pct ?? -1),
    );

    // Preços médios
    const precosAcc = new Map<string, number[]>();
    for (const i of itens) {
      const lista = precosAcc.get(i.item) ?? [];
      if (i.preco !== null) lista.push(Number(i.preco));
      precosAcc.set(i.item, lista);
    }
    const precosMedios = [...precosAcc.entries()]
      .filter(([, valores]) => valores.length > 0)
      .map(([nome, valores]) => ({
        nome,
        media:
          Math.round(
            (valores.reduce((a, b) => a + b, 0) / valores.length) * 100,
          ) / 100,
      }));

    return {
      kpis: { totalLojas, totalVisitas, pctSimGeral },
      porDia: contarPorDia(submissoes),
      porCategoria,
      porPergunta,
      oportunidades,
      ranking,
      precosMedios,
    };
  }
}
