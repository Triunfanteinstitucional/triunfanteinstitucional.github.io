import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { gravarGeo } from '../checklist/geo';
import { CreateMondelezSubmissaoDto } from './dto/create-mondelez-submissao.dto';
import { contarPorDia } from '../checklist/por-dia';
import { FiltrosSubmissaoDto } from '../checklist/dto/filtros-submissao.dto';
import { MONDELEZ_CANAIS, canaisDaFilial } from './mondelez.canais';

/// nome do item -> classificação (prioritario | inovacao | recomendado), do catálogo Mondelez
const MONDELEZ_NIVEL = new Map<string, string>();
for (const canal of MONDELEZ_CANAIS)
  for (const secao of canal.secoes)
    for (const itens of [
      secao.itens,
      ...Object.values(secao.porRegiao ?? {}).map((v) => v?.itens),
    ])
      for (const item of itens ?? []) MONDELEZ_NIVEL.set(item.nome, item.nivel);

@Injectable()
export class MondelezService {
  constructor(private readonly prisma: PrismaService) {}

  canais(filial?: string) {
    return { canais: canaisDaFilial(filial) };
  }

  async submit(dto: CreateMondelezSubmissaoDto) {
    const canal = canaisDaFilial(dto.filial).find((c) => c.id === dto.canal);
    if (!canal)
      throw new NotFoundException(`Canal "${dto.canal}" não encontrado`);

    const submissao = await this.prisma.submissoes.create({
      data: {
        marca: 'mondelez',
        industria: 'mondelez',
        canal: canal.nome,
        filial: dto.filial,
        cliente: dto.cliente,
        colaborador: dto.colaborador,
        data_visita: new Date(dto.dataVisita),
        data_envio: new Date(),
      },
    });

    await gravarGeo(this.prisma, submissao.id, dto);

    const respostas: Prisma.respostas_questionarioCreateManyInput[] = [];
    const itens: Prisma.itens_presencaCreateManyInput[] = [];
    let perguntaId = 1;

    for (const secaoResposta of dto.secoes) {
      const secaoDef = canal.secoes.find(
        (s) => s.titulo === secaoResposta.titulo,
      );
      if (!secaoDef) continue;

      respostas.push({
        submissao_id: submissao.id,
        pergunta_id: perguntaId++,
        pergunta_texto: `${secaoDef.titulo} — ${secaoDef.pergunta}`,
        resposta: secaoResposta.mixCorreto,
      });

      if (secaoDef.pontosExtras && secaoResposta.mixCorreto) {
        (secaoResposta.pontosExtras ?? []).forEach((p, i) => {
          respostas.push({
            submissao_id: submissao.id,
            pergunta_id: perguntaId++,
            pergunta_texto: `${secaoDef.titulo} — Ponto extra ${i + 1}`,
            resposta: null,
            observacoes: `Produto: ${p.produto ?? '-'} | Local: ${p.local ?? '-'}`,
          });
        });
      }

      // planograma (ordem de execução) e share (espaço) — gravados como linhas
      // extras no mesmo respostas_questionario, só quando a seção tem a pergunta.
      if (secaoDef.perguntaExecucao) {
        respostas.push({
          submissao_id: submissao.id,
          pergunta_id: perguntaId++,
          pergunta_texto: `${secaoDef.titulo} — ${secaoDef.perguntaExecucao}`,
          resposta: secaoResposta.execucaoCorreto ?? false,
        });
      }
      if (secaoDef.perguntaEspaco) {
        respostas.push({
          submissao_id: submissao.id,
          pergunta_id: perguntaId++,
          pergunta_texto: `${secaoDef.titulo} — ${secaoDef.perguntaEspaco}`,
          resposta: secaoResposta.espacoCorreto ?? false,
          observacoes: secaoResposta.medidasEspaco || null,
        });
      } else if (secaoResposta.medidasEspaco) {
        // seção sem pergunta de espaço (Bares, Indep): só as medidas, sem SIM/NÃO
        respostas.push({
          submissao_id: submissao.id,
          pergunta_id: perguntaId++,
          pergunta_texto: `${secaoDef.titulo} — Calculadora de espaço`,
          resposta: null,
          observacoes: secaoResposta.medidasEspaco,
        });
      }

      for (const item of secaoDef.itens) {
        itens.push({
          submissao_id: submissao.id,
          item: item.nome,
          secao: secaoDef.titulo,
          tipo: item.nivel,
          presente: String(secaoResposta.itensMarcados.includes(item.nome)),
        });
      }
    }

    if (respostas.length)
      await this.prisma.respostas_questionario.createMany({ data: respostas });
    if (itens.length)
      await this.prisma.itens_presenca.createMany({ data: itens });

    return { success: true, id: submissao.id };
  }

  private montarWhere(
    filtros: FiltrosSubmissaoDto,
  ): Prisma.submissoesWhereInput {
    const where: Prisma.submissoesWhereInput = { industria: 'mondelez' };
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

    // respostas SIM/NÃO (sortimento/mix, planograma, share) por visita — para dashboard e PDF
    const respostasQ = await this.prisma.respostas_questionario.findMany({
      where: { submissao_id: { in: ids } },
      orderBy: { pergunta_id: 'asc' },
    });
    const respostasPorSub = new Map<
      number,
      { pergunta: string; resposta: boolean | null; detalhe: string | null }[]
    >();
    for (const r of respostasQ) {
      if (r.submissao_id === null) continue;
      const lista = respostasPorSub.get(r.submissao_id) ?? [];
      lista.push({
        pergunta: r.pergunta_texto ?? '',
        resposta: r.resposta,
        detalhe: r.observacoes,
      });
      respostasPorSub.set(r.submissao_id, lista);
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
      .map((s) => {
        const ausentes = s.itens.filter((i) => i.presente === 'false');
        const porSecao = new Map<string, { nome: string; nivel?: string }[]>();
        for (const it of ausentes) {
          const lista = porSecao.get(it.secao ?? '') ?? [];
          lista.push({ nome: it.item, nivel: MONDELEZ_NIVEL.get(it.item) });
          porSecao.set(it.secao ?? '', lista);
        }
        return {
          cliente: s.cliente,
          filial: s.filial,
          canal: s.canal,
          colaborador: s.colaborador,
          dataVisita: s.data_visita,
          totalAusentes: ausentes.length,
          pct: s.pct,
          porSecao: [...porSecao.entries()].map(([secao, itensList]) => ({
            secao,
            itens: itensList,
          })),
          perguntas: respostasPorSub.get(s.id) ?? [],
        };
      });

    const ranking = [...ultimaPorLoja.values()]
      .sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1))
      .map((s) => ({
        cliente: s.cliente,
        filial: s.filial,
        canal: s.canal,
        dataVisita: s.data_visita,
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
