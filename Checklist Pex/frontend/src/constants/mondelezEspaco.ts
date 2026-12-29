/// Metas de espaço em loja da Mondelez, por categoria e região (tabelas
/// "Espaço em loja" do guia). A Mondelez atualiza os percentuais em Q1 e Q3 —
/// ao receber as tabelas novas, trocar os números aqui.

export type Regiao =
  | 'NORTE E NORDESTE'
  | 'MG/ES/INT. RJ'
  | 'GRANDE RJ'
  | 'GRANDE SP'
  | 'INTERIOR SP'
  | 'SUL'
  | 'CENTRO-OESTE'

export const REGIOES: Regiao[] = [
  'NORTE E NORDESTE',
  'MG/ES/INT. RJ',
  'GRANDE RJ',
  'GRANDE SP',
  'INTERIOR SP',
  'SUL',
  'CENTRO-OESTE',
]

export interface SegmentoEspaco {
  id: string
  nome: string
  descricao: string
}

/// Como a tabela se lê:
/// - 'segmento': cada meta é a parte da Mondelez dentro do próprio segmento
///   (mede-se o segmento inteiro e a parte Mondelez). Com `metaTotal`, o total
///   da categoria é a soma dos segmentos medidos.
/// - 'distribuicao': cada meta é a fatia de uma marca dentro do espaço da
///   Mondelez (as metas somam 100%). Mede-se o espaço total da categoria uma
///   vez e só os cm de cada marca; `metaTotal` é a parte da Mondelez na categoria.
export interface TabelaEspaco {
  modo: 'segmento' | 'distribuicao'
  segmentos: SegmentoEspaco[]
  /// por região, na mesma ordem de `segmentos`
  metas: Record<Regiao, number[]>
  metaTotal?: Record<Regiao, number>
  nomeTotal?: string
}

const r = (v: number[]): Record<Regiao, number> =>
  Object.fromEntries(REGIOES.map((reg, i) => [reg, v[i]])) as Record<Regiao, number>

/// ordem das regiões em todas as tabelas: N/NE, MG/ES/INT.RJ, GRANDE RJ,
/// GRANDE SP, INTERIOR SP, SUL, CENTRO-OESTE
export const TABELAS_ESPACO: Record<string, TabelaEspaco> = {
  CHOCOLATES: {
    modo: 'segmento',
    nomeTotal: 'Espaço total de chocolates',
    metaTotal: r([30, 29, 28, 35, 35, 35, 34]),
    segmentos: [
      { id: 'presenteavel', nome: 'Presenteáveis', descricao: 'Itens premium e importados' },
      { id: 'dark', nome: 'Dark', descricao: 'Concentração de cacau acima de 45%' },
      { id: 'impulso', nome: 'Impulso - BOS', descricao: 'Chocolates impulso com até 80g' },
      { id: 'tabuasRecheadas', nome: 'Tábuas recheadas', descricao: 'Tábuas recheadas' },
      { id: 'tabuasRegulares', nome: 'Tábuas regulares', descricao: 'Tábuas regulares' },
      { id: 'tabuasEconomicas', nome: 'Tábuas econômicas', descricao: 'Tábuas econômicas' },
      { id: 'chocowaffer', nome: 'Chocowafer', descricao: 'Chocowafer com mais de 80g' },
      { id: 'vbox', nome: 'V Box', descricao: 'Caixa de variedades' },
      { id: 'bombomBag', nome: 'Bombom Bag', descricao: 'Saco de bombom acima de 300g' },
    ],
    metas: {
      'NORTE E NORDESTE': [33, 31, 25, 78, 17, 53, 89, 19, 68],
      'MG/ES/INT. RJ': [28, 28, 17, 69, 12, 55, 84, 17, 40],
      'GRANDE RJ': [41, 20, 18, 64, 13, 42, 85, 19, 3],
      'GRANDE SP': [26, 27, 29, 56, 21, 41, 82, 38, 85],
      'INTERIOR SP': [34, 30, 27, 67, 19, 52, 87, 38, 86],
      SUL: [45, 29, 24, 69, 17, 75, 86, 35, 72],
      'CENTRO-OESTE': [21, 25, 25, 72, 18, 63, 87, 28, 73],
    },
  },
  BISCOITOS: {
    modo: 'segmento',
    nomeTotal: 'Espaço total de biscoitos',
    metaTotal: r([14, 14, 17, 17, 17, 17, 17]),
    segmentos: [
      { id: 'cookies', nome: 'Cookies', descricao: 'Cookies' },
      { id: 'recheadosAdulto', nome: 'Recheados doces adulto', descricao: 'Dois biscoitos e recheio no meio (não considerar wafer)' },
      { id: 'recheadosFun', nome: 'Recheados doces fun', descricao: 'Dois biscoitos e recheio no meio (não considerar wafer)' },
      { id: 'bemEstarDoce', nome: 'Bem-estar doce', descricao: 'Doces com ingredientes integrais e de bem-estar' },
      { id: 'personalCracker', nome: 'Personal cracker', descricao: 'Crackers em embalagem individual' },
    ],
    metas: {
      'NORTE E NORDESTE': [1, 17, 4, 15, 75],
      'MG/ES/INT. RJ': [1, 19, 11, 11, 57],
      'GRANDE RJ': [1, 9, 50, 18, 50],
      'GRANDE SP': [4, 31, 50, 28, 79],
      'INTERIOR SP': [3, 26, 34, 23, 79],
      SUL: [4, 24, 25, 21, 84],
      'CENTRO-OESTE': [1, 22, 13, 24, 76],
    },
  },
  'BALAS & GOMAS': {
    modo: 'segmento',
    segmentos: [
      { id: 'gomas', nome: 'Gomas', descricao: 'Total de gomas' },
      { id: 'balas', nome: 'Balas', descricao: 'Total de balas' },
    ],
    metas: {
      'NORTE E NORDESTE': [35, 30],
      'MG/ES/INT. RJ': [35, 30],
      'GRANDE RJ': [35, 30],
      'GRANDE SP': [35, 30],
      'INTERIOR SP': [35, 30],
      SUL: [35, 30],
      'CENTRO-OESTE': [35, 30],
    },
  },
  'BEBIDAS EM PÓ': {
    modo: 'distribuicao',
    nomeTotal: 'Espaço Mondelez na categoria',
    metaTotal: r([42, 41, 40, 65, 65, 48, 46]),
    segmentos: [
      { id: 'tang', nome: 'Tang', descricao: 'Fatia do espaço Mondelez (só envelopes)' },
      { id: 'clight', nome: 'Clight', descricao: 'Fatia do espaço Mondelez (só envelopes)' },
      { id: 'fresh', nome: 'Fresh', descricao: 'Fatia do espaço Mondelez (só envelopes)' },
    ],
    metas: {
      'NORTE E NORDESTE': [88, 6, 6],
      'MG/ES/INT. RJ': [62, 12, 26],
      'GRANDE RJ': [66, 9, 24],
      'GRANDE SP': [88, 11, 1],
      'INTERIOR SP': [89, 9, 1],
      SUL: [83, 16, 0],
      'CENTRO-OESTE': [92, 5, 3],
    },
  },
}

/// Seções dos outros canais (Bares, Indep) que usam a mesma tabela de uma
/// categoria do Super P. 7 Days não entra: é pães e bolos, sem tabela de espaço.
const ALIAS_SECAO: Record<string, string> = {
  'SORTIMENTO DE CHOCOLATES': 'CHOCOLATES',
  'SORTIMENTO GOMAS E BALAS': 'BALAS & GOMAS',
  'SORTIMENTO INT-SP': 'CHOCOLATES',
}

export function tabelaDaSecao(titulo: string): TabelaEspaco | undefined {
  return TABELAS_ESPACO[ALIAS_SECAO[titulo] ?? titulo]
}

/// Região Mondelez de cada filial. Filial fora da lista: o promotor escolhe a região.
export const REGIAO_DA_FILIAL: Record<string, Regiao> = {
  TSJ: 'INTERIOR SP', // São José dos Campos
  ABC: 'SUL',
  TCV: 'SUL',
  TPH: 'SUL',
  API: 'SUL',
  TBL: 'SUL',
  TBE: 'SUL', // RS
  TCA: 'CENTRO-OESTE', // Cuiabá
  MCD: 'CENTRO-OESTE',
  TCG: 'CENTRO-OESTE',
}
