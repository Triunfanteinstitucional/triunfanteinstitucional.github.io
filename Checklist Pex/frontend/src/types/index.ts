export interface Industria {
  id: string
  nome: string
  emoji: string | null
  corHeader: string | null
}

export interface Produto {
  id: number
  nome: string
  categoria: string
  imagemUrl: string | null
  canalCodigo: string | null
  nivel: string
  obrigatorio: boolean
  ordem: number
}

export interface CanalIndustria {
  id: number
  codigo: string
  nome: string
  ordem: number
}

export interface ReferenciaVisual {
  id: number
  categoria: string | null
  canalCodigo: string | null
  nivel: string | null
  imagemUrl: string
  texto: string | null
}

export interface IndustriaDetalhe extends Industria {
  produtos: Produto[]
  canais: CanalIndustria[]
  referenciasVisuais: ReferenciaVisual[]
}

export interface ItemPresenca {
  item: string
  presente: boolean | null
  preco?: number | null
}

export interface Submissao {
  id: number
  canal: string
  filial: string
  cliente: string
  colaborador: string
  dataVisita: string
  itens: ItemPresenca[]
}

export interface DashboardKpis {
  totalLojas: number
  totalVisitas: number
  pctItensPresentes: number | null
  canaisAtivos: number
  /// contagem SIM/NÃO e resultado da pesquisa de preço
  itensPresentes?: number
  itensAusentes?: number
  itensComPreco?: number
  valorTotal?: number | null
  precoMedio?: number | null
  /// média de itens presentes por loja (base: última visita de cada loja)
  mediaProdutosPorLoja?: number | null
}

export interface FamiliaResumo {
  categoria: string
  presentes: number
  ausentes: number
  total: number
  pctPresenca: number
  itensComPreco: number
  precoMedio: number | null
  valorTotal: number | null
}

export interface MixCanal {
  canal: string
  totalVisitas: number
  pctConformidade: number
}

export interface ItemLoja {
  cliente: string
  filial: string
  canal: string
  dataVisita: string
  pct: number | null
  presentes: number
  total: number
}

export interface OportunidadeLoja {
  cliente: string
  filial: string
  canal: string
  colaborador?: string
  dataVisita: string
  totalAusentes: number
  pct: number | null
  porCategoria: {
    categoria: string
    itens: { nome: string; nivel?: 'prioritario' | 'recomendado' | 'inovacao' }[]
  }[]
  /// itens marcados SIM, com o preço pesquisado (indústrias com captura de preço)
  totalPresentes?: number
  presentesPorCategoria?: {
    categoria: string
    itens: { nome: string; preco: number | null }[]
  }[]
  itensComPreco?: number
  valorTotal?: number | null
}

export interface FotoMarca {
  marca: string
  pergunta: string
  resposta: boolean | null
  fotoUrl: string
}

export interface VisitaFotos {
  cliente: string
  filial: string
  colaborador: string
  dataVisita: string
  fotos: FotoMarca[]
}

/// checklists respondidos em cada data de visita — da mais recente à mais antiga
export interface ChecklistsDoDia {
  dia: string
  total: number
}

export interface DashboardData {
  kpis: DashboardKpis | null
  porDia?: ChecklistsDoDia[]
  mixPorCanal: MixCanal[]
  porFamilia?: FamiliaResumo[]
  itensPorLoja: ItemLoja[]
  oportunidades: OportunidadeLoja[]
  ranking: ItemLoja[]
  fotosPorVisita?: VisitaFotos[]
}
