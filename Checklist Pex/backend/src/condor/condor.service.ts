import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { gravarGeo } from '../checklist/geo';
import { CreateCondorSubmissaoDto } from './dto/create-condor-submissao.dto';
import { contarPorDia } from '../checklist/por-dia';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';
import { CONDOR_CATEGORIAS } from './condor.perguntas';

@Injectable()
export class CondorService {
  constructor(private readonly prisma: PrismaService) {}

  categorias() {
    return { categorias: CONDOR_CATEGORIAS };
  }

  async submit(dto: CreateCondorSubmissaoDto) {
    const submissao = await this.prisma.submissoes.create({
      data: {
        marca: 'condor',
        industria: 'condor',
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

    if (dto.mixSelecionado.length) {
      await this.prisma.respostas_questionario.createMany({
        data: dto.mixSelecionado.map((m) => ({
          submissao_id: submissao.id,
          pergunta_id: m.id,
          pergunta_texto: m.label,
          resposta: true,
        })),
      });
    }

    const itens: Prisma.itens_presencaCreateManyInput[] = [];
    for (const e of dto.espacoGondola) {
      itens.push({
        submissao_id: submissao.id,
        item: `${e.categoriaId}_frentes_concorrente`,
        secao: 'espaco_gondola',
        preco: e.frentesConcorrente,
      });
      itens.push({
        submissao_id: submissao.id,
        item: `${e.categoriaId}_frentes_condor`,
        secao: 'espaco_gondola',
        preco: e.frentesCondor,
      });
    }
    for (const c of dto.clipStrip) {
      itens.push({
        submissao_id: submissao.id,
        item: `${c.categoriaId}_clipstrip`,
        secao: 'clip_strip',
        preco: c.nivel,
      });
    }
    if (itens.length)
      await this.prisma.itens_presenca.createMany({ data: itens });

    return { success: true, id: submissao.id };
  }

  private montarWhere(
    filtros: FiltrosSubmissaoDto,
  ): Prisma.submissoesWhereInput {
    const where: Prisma.submissoesWhereInput = { industria: 'condor' };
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

  private calcularScore(
    respostas: { pergunta_id: number | null; resposta: boolean | null }[],
    itens: {
      item: string;
      secao: string | null;
      preco: Prisma.Decimal | null;
    }[],
  ) {
    const respostaPorId = new Map(
      respostas.map((r) => [r.pergunta_id, r.resposta]),
    );
    const itemValor = new Map(
      itens.map((i) => [i.item, i.preco !== null ? Number(i.preco) : null]),
    );

    let possivel = 0;
    let alcancado = 0;
    const porCategoria: { categoriaId: string; nome: string; pct: number }[] =
      [];

    for (const cat of CONDOR_CATEGORIAS) {
      let catPossivel = 0;
      let catAlcancado = 0;
      for (const p of cat.perguntas) {
        catPossivel += p.pts;
        if (respostaPorId.get(p.id) === true) catAlcancado += p.pts;
      }
      catPossivel += cat.pontoExtra.pts;
      if (respostaPorId.get(cat.pontoExtra.id) === true)
        catAlcancado += cat.pontoExtra.pts;

      catPossivel += cat.espacoGondola.pts;
      const concorrente = itemValor.get(`${cat.id}_frentes_concorrente`) ?? 0;
      const condor = itemValor.get(`${cat.id}_frentes_condor`) ?? 0;
      if (concorrente + condor > 0 && condor >= concorrente)
        catAlcancado += cat.espacoGondola.pts;

      const maxClip = Math.max(...cat.clipStrip.pts);
      catPossivel += maxClip;
      const nivel = itemValor.get(`${cat.id}_clipstrip`);
      if (nivel !== null && nivel !== undefined)
        catAlcancado += cat.clipStrip.pts[nivel] ?? 0;

      possivel += catPossivel;
      alcancado += catAlcancado;
      porCategoria.push({
        categoriaId: cat.id,
        nome: cat.nome,
        pct:
          catPossivel === 0
            ? 0
            : Math.round((catAlcancado / catPossivel) * 100),
      });
    }

    return {
      pct: possivel === 0 ? 0 : Math.round((alcancado / possivel) * 100),
      porCategoria,
    };
  }

  async dashboard(filtros: FiltrosSubmissaoDto) {
    const submissoes = await this.prisma.submissoes.findMany({
      where: this.montarWhere(filtros),
      orderBy: [{ data_visita: 'desc' }, { criado_em: 'desc' }],
    });
    if (submissoes.length === 0) {
      return { kpis: null, porCategoria: [], ranking: [], oportunidades: [] };
    }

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

    const comScore = submissoes.map((s) => {
      const score = this.calcularScore(
        respostasPorSub.get(s.id) ?? [],
        itensPorSub.get(s.id) ?? [],
      );
      return { ...s, score };
    });

    const totalLojas = new Set(submissoes.map((s) => s.cliente)).size;
    const pctMedio = Math.round(
      comScore.reduce((acc, s) => acc + s.score.pct, 0) / comScore.length,
    );

    const porCategoriaAcc = new Map<
      string,
      { nome: string; soma: number; n: number }
    >();
    for (const s of comScore) {
      for (const c of s.score.porCategoria) {
        const acc = porCategoriaAcc.get(c.categoriaId) ?? {
          nome: c.nome,
          soma: 0,
          n: 0,
        };
        acc.soma += c.pct;
        acc.n++;
        porCategoriaAcc.set(c.categoriaId, acc);
      }
    }
    const porCategoria = [...porCategoriaAcc.entries()].map(
      ([categoriaId, d]) => ({
        categoriaId,
        nome: d.nome,
        pct: Math.round(d.soma / d.n),
      }),
    );

    const ultimaPorLoja = new Map<string, (typeof comScore)[number]>();
    for (const s of comScore) {
      const atual = ultimaPorLoja.get(s.cliente);
      if (!atual || s.data_visita > atual.data_visita)
        ultimaPorLoja.set(s.cliente, s);
    }

    const ranking = [...ultimaPorLoja.values()]
      .sort((a, b) => b.score.pct - a.score.pct)
      .map((s) => ({
        cliente: s.cliente,
        filial: s.filial,
        dataVisita: s.data_visita,
        pct: s.score.pct,
      }));

    const oportunidades = [...ultimaPorLoja.values()]
      .sort((a, b) => b.data_visita.getTime() - a.data_visita.getTime())
      .map((s) => {
        const resp = respostasPorSub.get(s.id) ?? [];
        const perguntasNao = resp.filter(
          (r) =>
            r.resposta === false &&
            r.pergunta_id !== null &&
            r.pergunta_id < 100,
        );
        return {
          cliente: s.cliente,
          filial: s.filial,
          colaborador: s.colaborador,
          dataVisita: s.data_visita,
          pct: s.score.pct,
          naoRespondidas: perguntasNao.map((r) => r.pergunta_texto ?? ''),
        };
      });

    return {
      kpis: { totalLojas, totalVisitas: submissoes.length, pctMedio },
      porDia: contarPorDia(submissoes),
      porCategoria,
      ranking,
      oportunidades,
    };
  }
}
