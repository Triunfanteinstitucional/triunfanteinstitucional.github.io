import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { IndustriasService } from '../industrias/industrias.service';
import { CreateSubmissaoDto } from './dto/create-submissao.dto';
import { contarPorDia } from './por-dia';
import { gravarGeo } from './geo';
import { FiltrosSubmissaoDto } from './dto/filtros-submissao.dto';

/// Corrige preço digitado sem o separador decimal.
///
/// No celular o promotor digita "877" querendo R$ 8,77, e o campo aceita como
/// R$ 877,00. Nenhum item do portfólio Bombril chega perto de R$ 100 (o maior é
/// da ordem de R$ 20, conferido nos catálogos de Zona Sul, Savegnago e Bistek),
/// então um inteiro >= 100 é sempre falta de vírgula. Divide por 100 até entrar
/// numa faixa plausível: 877 -> 8,77 | 291 -> 2,91 | 37500 -> 375 -> 3,75.
/// Valores com centavos e inteiros pequenos (R$ 7,00) passam intactos.
function normalizarPreco(valor: number | undefined): number | undefined {
  if (valor === undefined || valor === null) return valor;
  let v = valor;
  while (Number.isInteger(v) && v >= 100) v = v / 100;
  return v;
}

/// Indústrias em que a visita é avaliada contra a grade inteira do catálogo:
/// produto não respondido conta como ausente.
///
/// Bombril: o promotor marca SIM só no que a loja tem, então o branco já é NÃO
/// por definição.
///
/// Baly: mesmo com SIM/NÃO explícitos, o mix precisa ser medido contra o
/// catálogo inteiro. Sem isso uma visita com 1 item marcado aparecia como
/// "Completo" no dashboard — 1 de 1 = 100% — quando na verdade faltavam 76.
const GRADE_COMPLETA = new Set(['bombril', 'baly', 'medix']);

/// Indústrias em que o preço é normalizado no envio (ver `normalizarPreco`).
/// Bombril, Colgate e Baly — nas três o item mais caro do portfólio é da ordem
/// de R$ 25, então inteiro >= 100 é sempre falta de vírgula. A KraftHeinz fica
/// de fora: tem itens caros e o time dela digita certo.
const PRECO_SEM_VIRGULA = new Set(['bombril', 'colgate', 'baly']);

/// Soma de preços em ponto flutuante acumula resíduo (0,1 + 0,2 = 0,30000000000000004).
/// Arredonda para centavos antes de devolver ao front.
function centavos(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function parsePresente(valor: string | null): boolean | null {
  if (valor === 'true') return true;
  if (valor === 'false') return false;
  return null;
}

@Injectable()
export class ChecklistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly industrias: IndustriasService,
  ) {}

  async submit(slug: string, dto: CreateSubmissaoDto) {
    await this.industrias.findOne(slug);

    const submissao = await this.prisma.submissoes.create({
      data: {
        marca: slug,
        industria: slug,
        canal: dto.canal,
        filial: dto.filial,
        cliente: dto.cliente,
        colaborador: dto.colaborador,
        data_visita: new Date(dto.dataVisita),
        data_envio: new Date(),
      },
    });

    await gravarGeo(this.prisma, submissao.id, dto);

    await this.prisma.itens_presenca.createMany({
      data: dto.itens.map((item) => ({
        submissao_id: submissao.id,
        item: item.item,
        secao: '',
        tipo: '',
        presente: String(item.presente),
        preco: PRECO_SEM_VIRGULA.has(slug)
          ? (normalizarPreco(item.preco) ?? null)
          : (item.preco ?? null),
      })),
    });

    if (dto.respostasMarca?.length) {
      // SQL cru de propósito: o Prisma Client do servidor pode estar desatualizado
      // (sem o modelo respostas_marca) já que lá não roda `prisma generate`. Raw SQL
      // fala direto com a tabela e não depende do client gerado. Ver [[checklist-fotos-drive]].
      for (const r of dto.respostasMarca) {
        await this.prisma.$executeRaw`
          INSERT INTO respostas_marca (submissao_id, marca, pergunta, resposta, foto_url, criado_em)
          VALUES (
            ${submissao.id},
            ${r.marca},
            ${r.pergunta},
            ${r.resposta ?? null}::boolean,
            ${r.fotoUrl ?? null}::text,
            NOW()
          )
          ON CONFLICT (submissao_id, marca, pergunta)
          DO UPDATE SET resposta = EXCLUDED.resposta, foto_url = EXCLUDED.foto_url
        `;
      }
    }

    return { success: true, id: submissao.id };
  }

  /// Coordenadas das submissões pedidas, por id. Devolve mapa vazio quando as
  /// colunas ainda não existem no banco (instalação antiga), para não derrubar
  /// a listagem inteira por causa de um recurso opcional.
  private async geoPorSubmissao(ids: number[]) {
    const mapa = new Map<
      number,
      {
        latitude: number | null;
        longitude: number | null;
        precisaoM: number | null;
        geoErro: string | null;
      }
    >();
    if (!ids.length) return mapa;
    try {
      const linhas = await this.prisma.$queryRaw<
        {
          id: number;
          latitude: unknown;
          longitude: unknown;
          precisao_m: unknown;
          geo_erro: string | null;
        }[]
      >`
        SELECT id, latitude, longitude, precisao_m, geo_erro
          FROM submissoes
         WHERE id IN (${Prisma.join(ids)})
      `;
      const numero = (v: unknown) => (v === null || v === undefined ? null : Number(v));
      for (const l of linhas) {
        mapa.set(l.id, {
          latitude: numero(l.latitude),
          longitude: numero(l.longitude),
          precisaoM: numero(l.precisao_m),
          geoErro: l.geo_erro ?? null,
        });
      }
    } catch {
      // banco sem as colunas de geo: segue sem localização
    }
    return mapa;
  }

  private async montarWhere(
    slug: string,
    filtros: FiltrosSubmissaoDto,
  ): Promise<Prisma.submissoesWhereInput> {
    const where: Prisma.submissoesWhereInput = { industria: slug };
    if (filtros.canal) {
      // filtro robusto: casa tanto o código quanto o nome do canal, independente
      // de como a submissão foi gravada (legado gravava nome; atual, código).
      const canais = await this.mapaCanais(slug); // código -> nome
      const valores = new Set<string>([filtros.canal]);
      const nome = canais.get(filtros.canal);
      if (nome) valores.add(nome);
      for (const [cod, nm] of canais) if (nm === filtros.canal) valores.add(cod);
      where.canal = valores.size > 1 ? { in: [...valores] } : filtros.canal;
    }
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

  async list(slug: string, filtros: FiltrosSubmissaoDto) {
    const submissoes = await this.prisma.submissoes.findMany({
      where: await this.montarWhere(slug, filtros),
      orderBy: [{ data_visita: 'desc' }, { criado_em: 'desc' }],
    });
    if (submissoes.length === 0) return [];

    const ids = submissoes.map((s) => s.id);
    const itens = await this.prisma.itens_presenca.findMany({
      where: { submissao_id: { in: ids } },
      orderBy: { item: 'asc' },
    });

    const itensPorSubmissao = new Map<number, typeof itens>();
    for (const item of itens) {
      const lista = itensPorSubmissao.get(item.submissao_id) ?? [];
      lista.push(item);
      itensPorSubmissao.set(item.submissao_id, lista);
    }

    // Geolocalização por SQL cru: o findMany acima usa o Prisma Client do
    // servidor, que pode ser anterior às colunas de geo e simplesmente não as
    // traria. A consulta direta não depende do client gerado.
    const geo = await this.geoPorSubmissao(ids);

    return submissoes.map((s) => ({
      id: s.id,
      canal: s.canal,
      filial: s.filial,
      cliente: s.cliente,
      colaborador: s.colaborador,
      dataVisita: s.data_visita,
      ...(geo.get(s.id) ?? {}),
      itens: (itensPorSubmissao.get(s.id) ?? []).map((i) => ({
        item: i.item,
        secao: i.secao,
        presente: parsePresente(i.presente),
        preco: i.preco,
      })),
    }));
  }

  /// Categoria de cada produto: usa o catálogo cadastrado (Produto.categoria) quando existe;
  /// caso a indústria ainda não tenha catálogo seedado, agrupa pela primeira palavra do nome
  /// (mesma heurística usada no dashboard legado para indústrias sem categorias hardcoded).
  private async mapaCategorias(slug: string): Promise<Map<string, string>> {
    const produtos = await this.prisma.produto.findMany({
      where: { industriaId: slug },
    });
    return new Map(produtos.map((p) => [p.nome, p.categoria]));
  }

  /// nome do produto -> classificação para o PDF (prioritario | recomendado).
  /// obrigatorio no cadastro = prioritário. Genéricos não têm "inovação".
  private async mapaNiveis(slug: string): Promise<Map<string, string>> {
    const produtos = await this.prisma.produto.findMany({
      where: { industriaId: slug },
      select: { nome: true, nivel: true },
    });
    return new Map(
      produtos.map((p) => [
        p.nome,
        p.nivel === 'recomendado' ? 'recomendado' : 'prioritario',
      ]),
    );
  }

  /// código do canal (o que é gravado na submissão) -> nome amigável cadastrado.
  /// usado só para exibição no dashboard; o filtro continua batendo pelo código gravado.
  private async mapaCanais(slug: string): Promise<Map<string, string>> {
    const canais = await this.prisma.canalIndustria.findMany({
      where: { industriaId: slug },
    });
    return new Map(canais.map((c) => [c.codigo, c.nome]));
  }

  async canaisEstrutura(slug: string) {
    const industria = await this.industrias.findOne(slug);
    if (industria.produtos.length > 0) {
      const canais =
        industria.canais.length > 0
          ? industria.canais.map((c) => c.codigo)
          : await this.canaisDistintos(slug);
      const estrutura: Record<string, { produtos: string[] }> = {};
      for (const canal of canais) {
        estrutura[canal] = {
          produtos: industria.produtos
            .filter((p) => p.canalCodigo === null || p.canalCodigo === canal)
            .map((p) => p.nome),
        };
      }
      return estrutura;
    }

    // Fallback: deriva do histórico real de submissões desta indústria (nunca de outras).
    const rows = await this.prisma.$queryRaw<
      { canal: string; item: string }[]
    >(Prisma.sql`
      SELECT s.canal, i.item
      FROM submissoes s
      JOIN itens_presenca i ON s.id = i.submissao_id
      WHERE s.industria = ${slug}
      GROUP BY s.canal, i.item
      ORDER BY s.canal, i.item
    `);
    const estrutura: Record<string, { produtos: string[] }> = {};
    for (const row of rows) {
      if (!estrutura[row.canal]) estrutura[row.canal] = { produtos: [] };
      if (!estrutura[row.canal].produtos.includes(row.item))
        estrutura[row.canal].produtos.push(row.item);
    }
    return estrutura;
  }

  private async canaisDistintos(slug: string): Promise<string[]> {
    const rows = await this.prisma.submissoes.findMany({
      where: { industria: slug },
      distinct: ['canal'],
      select: { canal: true },
    });
    return rows.map((r) => r.canal);
  }

  async dashboard(slug: string, filtros: FiltrosSubmissaoDto) {
    await this.industrias.findOne(slug);
    const categorias = await this.mapaCategorias(slug);
    const categoriaDe = (item: string) =>
      categorias.get(item) ?? item.split(' ')[0];
    const canaisNome = await this.mapaCanais(slug);
    const nomeCanal = (codigo: string) => canaisNome.get(codigo) ?? codigo;
    const niveis = await this.mapaNiveis(slug);
    const nivelDe = (item: string) => niveis.get(item);

    const submissoes = await this.prisma.submissoes.findMany({
      where: await this.montarWhere(slug, filtros),
      orderBy: [{ data_visita: 'desc' }, { criado_em: 'desc' }],
    });

    if (submissoes.length === 0) {
      return {
        kpis: null,
        porDia: [],
        mixPorCanal: [],
        itensPorLoja: [],
        oportunidades: [],
        ranking: [],
      };
    }

    const ids = submissoes.map((s) => s.id);
    const itens = await this.prisma.itens_presenca.findMany({
      where: { submissao_id: { in: ids } },
    });

    const itensPorSubmissao = new Map<
      number,
      { item: string; presente: boolean | null; preco: number | null }[]
    >();
    for (const item of itens) {
      const lista = itensPorSubmissao.get(item.submissao_id) ?? [];
      lista.push({
        item: item.item,
        presente: parsePresente(item.presente),
        // Decimal do Prisma -> número, para o front somar sem converter
        preco: item.preco === null ? null : Number(item.preco),
      });
      itensPorSubmissao.set(item.submissao_id, lista);
    }

    // Bombril: item que não veio na submissão conta como NÃO, e cada visita é
    // medida contra a grade inteira do catálogo. Sem isso o denominador varia
    // por família (uma tinha 152 avaliações e outra 250, dependendo do que cada
    // promotor chegou a marcar) e os percentuais ficam incomparáveis.
    if (GRADE_COMPLETA.has(slug)) {
      const catalogo = await this.prisma.produto.findMany({
        where: { industriaId: slug, ativo: true },
        select: { nome: true, canalCodigo: true },
      });
      for (const s of submissoes) {
        const lista = itensPorSubmissao.get(s.id) ?? [];
        const jaTem = new Set(lista.map((i) => i.item));
        for (const prod of catalogo) {
          // respeita produto escopado por canal, quando houver
          if (prod.canalCodigo !== null && prod.canalCodigo !== s.canal) continue;
          if (jaTem.has(prod.nome)) continue;
          lista.push({ item: prod.nome, presente: false, preco: null });
        }
        itensPorSubmissao.set(s.id, lista);
      }
    }

    const visitas = submissoes.map((s) => ({
      id: s.id,
      cliente: s.cliente,
      filial: s.filial,
      colaborador: s.colaborador,
      canal: nomeCanal(s.canal),
      dataVisita: s.data_visita,
      itens: itensPorSubmissao.get(s.id) ?? [],
    }));

    // ── KPIs ────────────────────────────────────────────────────────────
    const totalLojas = new Set(visitas.map((v) => v.cliente)).size;
    const totalVisitas = visitas.length;
    let totalItens = 0;
    let presentesItens = 0;
    for (const v of visitas) {
      for (const it of v.itens) {
        if (it.presente !== null) {
          totalItens++;
          if (it.presente) presentesItens++;
        }
      }
    }
    const pctItens =
      totalItens === 0 ? null : Math.round((presentesItens / totalItens) * 100);
    // Valores da pesquisa de preço (indústrias que capturam preço no SIM).
    // Fica null quando ninguém informou preço, para o front esconder o bloco.
    let somaPrecos = 0;
    let itensComPreco = 0;
    for (const v of visitas) {
      for (const it of v.itens) {
        if (it.presente === true && it.preco !== null) {
          somaPrecos += it.preco;
          itensComPreco++;
        }
      }
    }
    const kpis = {
      totalLojas,
      totalVisitas,
      pctItensPresentes: pctItens,
      canaisAtivos: new Set(visitas.map((v) => v.canal)).size,
      itensPresentes: presentesItens,
      itensAusentes: totalItens - presentesItens,
      itensComPreco,
      valorTotal: itensComPreco === 0 ? null : centavos(somaPrecos),
      precoMedio:
        itensComPreco === 0 ? null : centavos(somaPrecos / itensComPreco),
      // preenchido depois, quando a última visita de cada loja já foi apurada
      mediaProdutosPorLoja: null as number | null,
    };

    // ── Mix por canal ───────────────────────────────────────────────────
    const porCanal = new Map<
      string,
      { total: number; presentes: number; itens: number }
    >();
    for (const v of visitas) {
      const acc = porCanal.get(v.canal) ?? { total: 0, presentes: 0, itens: 0 };
      acc.total++;
      const validos = v.itens.filter((i) => i.presente !== null);
      acc.presentes += validos.filter((i) => i.presente).length;
      acc.itens += validos.length;
      porCanal.set(v.canal, acc);
    }
    const mixPorCanal = [...porCanal.entries()]
      .map(([canal, d]) => ({
        canal,
        totalVisitas: d.total,
        pctConformidade:
          d.itens === 0 ? 0 : Math.round((d.presentes / d.itens) * 100),
      }))
      .sort((a, b) => b.pctConformidade - a.pctConformidade);

    // ── Última visita por loja (base de cobertura/oportunidades/ranking) ─
    const ultimaPorLoja = new Map<string, (typeof visitas)[number]>();
    for (const v of visitas) {
      const atual = ultimaPorLoja.get(v.cliente);
      if (!atual || v.dataVisita > atual.dataVisita)
        ultimaPorLoja.set(v.cliente, v);
    }
    const lojas = [...ultimaPorLoja.values()];

    const comPct = lojas.map((v) => {
      const validos = v.itens.filter((i) => i.presente !== null);
      const presentes = validos.filter((i) => i.presente).length;
      const pct =
        validos.length === 0
          ? null
          : Math.round((presentes / validos.length) * 100);
      return { ...v, pct, presentes, total: validos.length };
    });

    const itensPorLoja = [...comPct]
      .sort((a, b) => b.dataVisita.getTime() - a.dataVisita.getTime())
      .map((v) => ({
        cliente: v.cliente,
        filial: v.filial,
        canal: v.canal,
        dataVisita: v.dataVisita,
        pct: v.pct,
        presentes: v.presentes,
        total: v.total,
      }));

    const oportunidades = [...comPct]
      .sort((a, b) => b.dataVisita.getTime() - a.dataVisita.getTime())
      .map((v) => {
        const ausentes = v.itens.filter((i) => i.presente === false);
        const porCategoria = new Map<
          string,
          { nome: string; nivel?: string }[]
        >();
        for (const it of ausentes) {
          const cat = categoriaDe(it.item);
          const lista = porCategoria.get(cat) ?? [];
          lista.push({ nome: it.item, nivel: nivelDe(it.item) });
          porCategoria.set(cat, lista);
        }
        // Itens marcados SIM, com o preço pesquisado — mesma quebra por categoria
        // usada nos ausentes, para o dashboard e o PDF mostrarem os dois lados.
        const presentes = v.itens.filter((i) => i.presente === true);
        const presentesPorCategoria = new Map<
          string,
          { nome: string; preco: number | null }[]
        >();
        for (const it of presentes) {
          const cat = categoriaDe(it.item);
          const lista = presentesPorCategoria.get(cat) ?? [];
          lista.push({ nome: it.item, preco: it.preco });
          presentesPorCategoria.set(cat, lista);
        }
        const comPreco = presentes.filter((i) => i.preco !== null);
        const valorTotal = comPreco.reduce((acc, i) => acc + (i.preco ?? 0), 0);

        return {
          cliente: v.cliente,
          filial: v.filial,
          canal: v.canal,
          colaborador: v.colaborador,
          dataVisita: v.dataVisita,
          totalAusentes: ausentes.length,
          totalPresentes: presentes.length,
          pct: v.pct,
          porCategoria: [...porCategoria.entries()].map(
            ([categoria, itensList]) => ({ categoria, itens: itensList }),
          ),
          presentesPorCategoria: [...presentesPorCategoria.entries()].map(
            ([categoria, itensList]) => ({ categoria, itens: itensList }),
          ),
          itensComPreco: comPreco.length,
          valorTotal: comPreco.length === 0 ? null : centavos(valorTotal),
        };
      });

    // ranking mantém ordenação por score (propósito da tabela); itensPorLoja passou a ordenar por data.
    const ranking = [...itensPorLoja].sort(
      (a, b) => (b.pct ?? -1) - (a.pct ?? -1),
    );

    // ── Média de produtos por loja ─────────────────────────────────────
    // Base é a última visita de cada loja (mesma base do ranking/cobertura),
    // senão uma loja visitada 3x pesaria o triplo na média.
    kpis.mediaProdutosPorLoja =
      comPct.length === 0
        ? null
        : centavos(
            comPct.reduce((acc, v) => acc + v.presentes, 0) / comPct.length,
          );

    // ── Agregado por família (categoria do catálogo) ───────────────────
    // Alimenta o gráfico de presença por família e o preço médio de cada uma.
    const fam = new Map<
      string,
      { presentes: number; ausentes: number; soma: number; comPreco: number }
    >();
    for (const v of visitas) {
      for (const it of v.itens) {
        if (it.presente === null) continue;
        const cat = categoriaDe(it.item);
        const acc = fam.get(cat) ?? {
          presentes: 0,
          ausentes: 0,
          soma: 0,
          comPreco: 0,
        };
        if (it.presente) {
          acc.presentes++;
          if (it.preco !== null) {
            acc.soma += it.preco;
            acc.comPreco++;
          }
        } else {
          acc.ausentes++;
        }
        fam.set(cat, acc);
      }
    }
    const porFamilia = [...fam.entries()]
      .map(([categoria, d]) => {
        const total = d.presentes + d.ausentes;
        return {
          categoria,
          presentes: d.presentes,
          ausentes: d.ausentes,
          total,
          pctPresenca: total === 0 ? 0 : Math.round((d.presentes / total) * 100),
          itensComPreco: d.comPreco,
          precoMedio: d.comPreco === 0 ? null : centavos(d.soma / d.comPreco),
          valorTotal: d.comPreco === 0 ? null : centavos(d.soma),
        };
      })
      .sort((a, b) => b.pctPresenca - a.pctPresenca);

    // ── Fotos por visita (Marcas Próprias) ─────────────────────────────
    // SQL cru de propósito (ver comentário no submit): não depende do Prisma Client
    // gerado no servidor conhecer o modelo respostas_marca.
    const respostasMarca = await this.prisma.$queryRaw<
      {
        submissao_id: number;
        marca: string;
        pergunta: string;
        resposta: boolean | null;
        foto_url: string;
      }[]
    >(Prisma.sql`
      SELECT submissao_id, marca, pergunta, resposta, foto_url
      FROM respostas_marca
      WHERE foto_url IS NOT NULL
        AND submissao_id IN (${Prisma.join(ids)})
      ORDER BY id ASC
    `);
    const submMap = new Map(submissoes.map((s) => [s.id, s]));
    const porVisita = new Map<
      number,
      { marca: string; pergunta: string; resposta: boolean | null; fotoUrl: string }[]
    >();
    for (const r of respostasMarca) {
      const lista = porVisita.get(r.submissao_id) ?? [];
      lista.push({
        marca: r.marca,
        pergunta: r.pergunta,
        resposta: r.resposta,
        fotoUrl: r.foto_url,
      });
      porVisita.set(r.submissao_id, lista);
    }
    const fotosPorVisita = [...porVisita.entries()]
      .map(([id, fotos]) => {
        const s = submMap.get(id)!;
        return {
          cliente: s.cliente,
          filial: s.filial,
          colaborador: s.colaborador,
          dataVisita: s.data_visita,
          fotos,
        };
      })
      .sort((a, b) => b.dataVisita.getTime() - a.dataVisita.getTime());

    return {
      kpis,
      porDia: contarPorDia(submissoes),
      mixPorCanal,
      porFamilia,
      itensPorLoja,
      oportunidades,
      ranking,
      fotosPorVisita,
    };
  }
}
