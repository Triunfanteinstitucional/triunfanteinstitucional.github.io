/**
 * Monta a planilha detalhada da pesquisa Bombril no próprio navegador.
 *
 * Usa duas rotas que já existem: o catálogo da indústria e a lista bruta de
 * submissões (com item, presente e preço). Nada de novo no servidor.
 *
 * Regra central: toda visita é avaliada contra a GRADE COMPLETA do catálogo —
 * item que não foi respondido conta como NÃO. Sem isso as visitas não se
 * comparam, porque cada promotor marca uma quantidade diferente de itens.
 */
import type { IndustriaDetalhe } from '../types'
import { gerarXlsx, baixarBlob, type Aba } from './xlsx'

interface ItemSubmissao {
  item: string
  /// seção do checklist — vira a família quando a indústria não tem catálogo
  secao?: string | null
  presente: boolean | null
  preco: number | string | null
}
export interface SubmissaoBruta {
  canal: string
  filial: string
  cliente: string
  colaborador?: string | null
  dataVisita: string
  itens: ItemSubmissao[]
  /// geolocalização do envio — hoje só a Baly captura; nas demais vem nulo
  latitude?: number | null
  longitude?: number | null
  precisaoM?: number | null
  geoErro?: string | null
}

const r2 = (n: number | null) => (n === null ? null : Math.round(n * 100) / 100)
const r1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10)
/// Excel guarda porcentagem como fração; o formato aplica o "%"
const pct = (parte: number, todo: number) => (todo === 0 ? null : Math.round((parte / todo) * 1000) / 1000)
const media = (v: number[]) => (v.length === 0 ? null : r2(v.reduce((a, b) => a + b, 0) / v.length))
const dataBr = (iso: string) => (iso || '').slice(0, 10).split('-').reverse().join('/')

interface Linha {
  cliente: string
  filial: string
  canal: string
  colaborador: string
  data: string
  familia: string
  produto: string
  presente: boolean
  preco: number | null
  marcado: boolean
}

/// "🍫 GÔNDOLA - CHOCOLATE" e "GÔNDOLA - CHOCOLATE" são a mesma seção: tira o emoji.
const familiaDaSecao = (secao?: string | null) =>
  (secao || '').replace(/^[^\p{L}\p{N}]+/u, '').trim() || 'Geral'

export function gerarPlanilhaBombril(industria: IndustriaDetalhe, submissoes: SubmissaoBruta[]) {
  const grade = [...industria.produtos]
    .sort((a, b) => a.ordem - b.ordem)
    .map((p) => ({ nome: p.nome, familia: p.categoria, canal: p.canalCodigo }))

  const linhas: Linha[] = []
  for (const s of submissoes) {
    const porNome = new Map(s.itens.map((i) => [i.item, i]))
    // Indústrias com mix por canal: a visita só é medida contra os itens do canal dela.
    // Sem catálogo cadastrado (Mars, Mondelez, Condor…) a grade é o que a própria
    // visita respondeu, com a seção do checklist como família.
    const gradeVisita = grade.length
      ? grade.filter((g) => !g.canal || g.canal === s.canal)
      : s.itens.map((i) => ({ nome: i.item, familia: familiaDaSecao(i.secao), canal: null }))
    for (const g of gradeVisita) {
      const reg = porNome.get(g.nome)
      const presente = reg?.presente === true
      const bruto = reg?.preco
      const preco = bruto === null || bruto === undefined ? null : Number(bruto)
      linhas.push({
        cliente: (s.cliente || '').trim(),
        filial: s.filial,
        canal: s.canal,
        colaborador: (s.colaborador || '').trim(),
        data: dataBr(s.dataVisita),
        familia: g.familia,
        produto: g.nome,
        presente,
        preco: presente ? preco : null,
        marcado: Boolean(reg),
      })
    }
  }

  const TAMANHO_GRADE = grade.length || new Set(linhas.map((l) => l.produto)).size

  const precos = (arr: Linha[]) => arr.filter((l) => l.preco !== null).map((l) => l.preco as number)
  const agrupar = <T>(arr: Linha[], chave: (l: Linha) => string) => {
    const m = new Map<string, Linha[]>()
    for (const l of arr) {
      const k = chave(l)
      if (!m.has(k)) m.set(k, [])
      m.get(k)!.push(l)
    }
    return m as unknown as Map<string, Linha[]> & T
  }

  // ── Resumo ────────────────────────────────────────────────────────────
  const sim = linhas.filter((l) => l.presente).length
  const lojas = new Set(linhas.map((l) => l.cliente)).size
  const marcados = linhas.filter((l) => l.marcado).length
  const canais = agrupar(linhas, (l) => l.canal)
  const familias = agrupar(linhas, (l) => l.familia)

  const fmt = (v: number | null, tipo: string) => {
    if (v === null) return '—'
    if (tipo === 'moeda') return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    if (tipo === 'pct') return (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'
    return v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  }
  const indicadores: [string, number | null, string][] = [
    ['Visitas registradas', submissoes.length, 'numero'],
    ['Lojas atendidas (nomes de cliente distintos)', lojas, 'numero'],
    ['Visitas repetidas na mesma loja', submissoes.length - lojas, 'numero'],
    ['Canais atendidos', canais.size, 'numero'],
    ['Famílias do catálogo', familias.size, 'numero'],
    ['Itens da grade (catálogo)', TAMANHO_GRADE, 'numero'],
    ['Avaliações (visitas x grade)', linhas.length, 'numero'],
    ['Itens encontrados (SIM)', sim, 'numero'],
    ['Itens não encontrados (NÃO)', linhas.length - sim, 'numero'],
    ['% de itens encontrados', pct(sim, linhas.length), 'pct'],
    ['Média de itens encontrados por loja', r1(sim / (lojas || 1)), 'numero'],
    ['Itens marcados pelo promotor', marcados, 'numero'],
    ['Itens em branco contados como NÃO', linhas.length - marcados, 'numero'],
    ['Itens com preço coletado', precos(linhas).length, 'numero'],
    ['Preço médio geral (referência)', media(precos(linhas)), 'moeda'],
  ]

  const abaResumo: Aba = {
    nome: 'Resumo',
    colunas: [
      { titulo: 'Indicador', chave: 'indicador', tipo: 'texto', largura: 42 },
      { titulo: 'Valor', chave: 'texto', tipo: 'texto', largura: 20 },
      { titulo: 'Valor (número)', chave: 'numero', tipo: 'numero', largura: 16 },
    ],
    linhas: indicadores.map(([indicador, valor, tipo]) => ({
      indicador,
      texto: fmt(valor, tipo),
      numero: valor,
    })),
  }

  // ── Por Cliente ───────────────────────────────────────────────────────
  const abaCliente: Aba = {
    nome: 'Por Cliente',
    colunas: [
      { titulo: 'Cliente', chave: 'cliente', tipo: 'texto', largura: 32 },
      { titulo: 'Canal', chave: 'canal', tipo: 'texto', largura: 16 },
      { titulo: 'Filial', chave: 'filial', tipo: 'texto', largura: 12 },
      { titulo: 'Colaborador', chave: 'colaborador', tipo: 'texto', largura: 18 },
      { titulo: 'Data', chave: 'data', tipo: 'texto', largura: 11 },
      { titulo: 'Itens da grade', chave: 'total', tipo: 'numero', largura: 13 },
      { titulo: 'Encontrados', chave: 'sim', tipo: 'numero', largura: 12 },
      { titulo: 'Não encontrados', chave: 'nao', tipo: 'numero', largura: 15 },
      { titulo: '% Encontrados', chave: 'pctSim', tipo: 'pct', largura: 14 },
      { titulo: '% Não encontrados', chave: 'pctNao', tipo: 'pct', largura: 17 },
      { titulo: 'Itens marcados na visita', chave: 'marcados', tipo: 'numero', largura: 21 },
      { titulo: 'Itens com preço', chave: 'comPreco', tipo: 'numero', largura: 14 },
      { titulo: 'Preço médio da loja', chave: 'precoMedio', tipo: 'moeda', largura: 18 },
    ],
    linhas: [...agrupar(linhas, (l) => l.cliente).entries()]
      .map(([cliente, arr]) => {
        const s = arr.filter((l) => l.presente).length
        return {
          cliente,
          canal: arr[0].canal,
          filial: arr[0].filial,
          colaborador: arr[0].colaborador,
          data: arr[0].data,
          total: arr.length,
          sim: s,
          nao: arr.length - s,
          pctSim: pct(s, arr.length),
          pctNao: pct(arr.length - s, arr.length),
          marcados: arr.filter((l) => l.marcado).length,
          comPreco: precos(arr).length,
          precoMedio: media(precos(arr)),
        }
      })
      .sort((a, b) => (b.pctSim ?? 0) - (a.pctSim ?? 0)),
  }

  // ── Por Família ───────────────────────────────────────────────────────
  const abaFamilia: Aba = {
    nome: 'Por Família',
    colunas: [
      { titulo: 'Família', chave: 'familia', tipo: 'texto', largura: 30 },
      { titulo: 'Itens da grade', chave: 'total', tipo: 'numero', largura: 13 },
      { titulo: 'Encontrados', chave: 'sim', tipo: 'numero', largura: 12 },
      { titulo: 'Não encontrados', chave: 'nao', tipo: 'numero', largura: 15 },
      { titulo: '% Encontrados', chave: 'pctSim', tipo: 'pct', largura: 14 },
      { titulo: 'Itens com preço', chave: 'comPreco', tipo: 'numero', largura: 14 },
      { titulo: 'Preço médio da família', chave: 'precoMedio', tipo: 'moeda', largura: 21 },
    ],
    linhas: [...familias.entries()]
      .map(([familia, arr]) => {
        const s = arr.filter((l) => l.presente).length
        return {
          familia,
          total: arr.length,
          sim: s,
          nao: arr.length - s,
          pctSim: pct(s, arr.length),
          comPreco: precos(arr).length,
          precoMedio: media(precos(arr)),
        }
      })
      .sort((a, b) => (b.pctSim ?? 0) - (a.pctSim ?? 0)),
  }

  // ── Cliente x Família ─────────────────────────────────────────────────
  const abaCruz: Aba = {
    nome: 'Cliente x Família',
    colunas: [
      { titulo: 'Cliente', chave: 'cliente', tipo: 'texto', largura: 32 },
      { titulo: 'Canal', chave: 'canal', tipo: 'texto', largura: 16 },
      { titulo: 'Família', chave: 'familia', tipo: 'texto', largura: 30 },
      { titulo: 'Itens', chave: 'total', tipo: 'numero', largura: 8 },
      { titulo: 'Encontrados', chave: 'sim', tipo: 'numero', largura: 12 },
      { titulo: '% Encontrados', chave: 'pctSim', tipo: 'pct', largura: 14 },
      { titulo: 'Preço médio', chave: 'precoMedio', tipo: 'moeda', largura: 13 },
    ],
    linhas: [...agrupar(linhas, (l) => l.cliente + '||' + l.familia).values()]
      .map((arr) => {
        const s = arr.filter((l) => l.presente).length
        return {
          cliente: arr[0].cliente,
          canal: arr[0].canal,
          familia: arr[0].familia,
          total: arr.length,
          sim: s,
          pctSim: pct(s, arr.length),
          precoMedio: media(precos(arr)),
        }
      })
      .sort((a, b) => a.cliente.localeCompare(b.cliente) || (b.pctSim ?? 0) - (a.pctSim ?? 0)),
  }

  // ── Por Canal ─────────────────────────────────────────────────────────
  const abaCanal: Aba = {
    nome: 'Por Canal',
    colunas: [
      { titulo: 'Canal', chave: 'canal', tipo: 'texto', largura: 20 },
      { titulo: 'Lojas', chave: 'lojas', tipo: 'numero', largura: 8 },
      { titulo: 'Itens da grade', chave: 'total', tipo: 'numero', largura: 13 },
      { titulo: 'Encontrados', chave: 'sim', tipo: 'numero', largura: 12 },
      { titulo: '% Encontrados', chave: 'pctSim', tipo: 'pct', largura: 14 },
      { titulo: 'Média de itens por loja', chave: 'mediaLoja', tipo: 'numero', largura: 20 },
      { titulo: 'Preço médio', chave: 'precoMedio', tipo: 'moeda', largura: 13 },
    ],
    linhas: [...canais.entries()]
      .map(([canal, arr]) => {
        const s = arr.filter((l) => l.presente).length
        const nLojas = new Set(arr.map((l) => l.cliente)).size
        return {
          canal,
          lojas: nLojas,
          total: arr.length,
          sim: s,
          pctSim: pct(s, arr.length),
          mediaLoja: r1(s / nLojas),
          precoMedio: media(precos(arr)),
        }
      })
      .sort((a, b) => (b.pctSim ?? 0) - (a.pctSim ?? 0)),
  }

  // ── Itens (unitário) ──────────────────────────────────────────────────
  const abaItens: Aba = {
    nome: 'Itens',
    colunas: [
      { titulo: 'Cliente', chave: 'cliente', tipo: 'texto', largura: 30 },
      { titulo: 'Canal', chave: 'canal', tipo: 'texto', largura: 16 },
      { titulo: 'Filial', chave: 'filial', tipo: 'texto', largura: 12 },
      { titulo: 'Colaborador', chave: 'colaborador', tipo: 'texto', largura: 18 },
      { titulo: 'Data', chave: 'data', tipo: 'texto', largura: 11 },
      { titulo: 'Família', chave: 'familia', tipo: 'texto', largura: 26 },
      { titulo: 'Produto', chave: 'produto', tipo: 'texto', largura: 46 },
      { titulo: 'Encontrado', chave: 'encontrado', tipo: 'texto', largura: 12 },
      { titulo: 'Origem da resposta', chave: 'origem', tipo: 'texto', largura: 30 },
      { titulo: 'Preço unitário', chave: 'preco', tipo: 'moeda', largura: 14 },
    ],
    linhas: linhas.map((l) => ({
      ...l,
      encontrado: l.presente ? 'SIM' : 'NÃO',
      origem: l.marcado ? 'Marcado pelo promotor' : 'Em branco → contado como NÃO',
    })),
  }

  // ── Localização (uma linha por visita) ────────────────────────────────
  // Só entra na planilha se alguma visita trouxe coordenada ou motivo de falha —
  // nas indústrias que não capturam geo, a aba nem aparece.
  const temGeo = submissoes.some(
    (s) => s.latitude != null || s.longitude != null || s.geoErro,
  )
  const abaLocalizacao: Aba | null = !temGeo
    ? null
    : {
        nome: 'Localização',
        colunas: [
          { titulo: 'Cliente', chave: 'cliente', tipo: 'texto', largura: 30 },
          { titulo: 'Canal', chave: 'canal', tipo: 'texto', largura: 16 },
          { titulo: 'Filial', chave: 'filial', tipo: 'texto', largura: 12 },
          { titulo: 'Colaborador', chave: 'colaborador', tipo: 'texto', largura: 18 },
          { titulo: 'Data', chave: 'data', tipo: 'texto', largura: 11 },
          { titulo: 'Latitude', chave: 'latitude', tipo: 'texto', largura: 14 },
          { titulo: 'Longitude', chave: 'longitude', tipo: 'texto', largura: 14 },
          { titulo: 'Precisão (m)', chave: 'precisao', tipo: 'numero', largura: 12 },
          { titulo: 'Google Maps', chave: 'maps', tipo: 'texto', largura: 52 },
          { titulo: 'Observação', chave: 'obs', tipo: 'texto', largura: 38 },
        ],
        linhas: submissoes.map((s) => {
          const tem = s.latitude != null && s.longitude != null
          return {
            cliente: (s.cliente || '').trim(),
            canal: s.canal,
            filial: s.filial,
            colaborador: (s.colaborador || '').trim(),
            data: dataBr(s.dataVisita),
            // texto, não número: o Excel arredondaria a coordenada e ela
            // deixaria de apontar para a loja certa
            latitude: tem ? String(s.latitude) : '',
            longitude: tem ? String(s.longitude) : '',
            precisao: s.precisaoM ?? null,
            maps: tem ? `https://www.google.com/maps?q=${s.latitude},${s.longitude}` : '',
            obs: tem ? '' : (s.geoErro ?? 'Visita anterior ao registro de localização'),
          }
        }),
      }

  const blob = gerarXlsx(
    [abaResumo, abaCliente, abaFamilia, abaCruz, abaCanal, abaItens, abaLocalizacao].filter(
      (a): a is Aba => a !== null,
    ),
  )
  const hoje = new Date().toISOString().slice(0, 10).split('-').reverse().join('-')
  // O nome vem da indústria: a mesma planilha atende Bombril e Baly.
  baixarBlob(blob, `${industria.nome} - Pesquisa de Campo ${hoje}.xlsx`)
}
