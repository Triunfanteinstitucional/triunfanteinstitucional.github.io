export interface ColgatePergunta {
  id: number;
  categoria: 'oral' | 'pessoal' | 'limpeza' | 'execucao';
  texto: string;
  /// nomes dos campos de preço associados a esta pergunta (se houver)
  precos?: string[];
}

export const COLGATE_CATEGORIAS: Record<ColgatePergunta['categoria'], string> =
  {
    oral: 'Higiene Oral',
    pessoal: 'Higiene Pessoal',
    limpeza: 'Limpeza do Lar',
    execucao: 'Execução no PDV',
  };

export const COLGATE_PERGUNTAS: ColgatePergunta[] = [
  {
    id: 1,
    categoria: 'oral',
    texto:
      'Quarteto creme dental 120g (MPA/Xtra White/Sorriso Brancos/Sorriso Tripla) presente?',
    precos: [
      'Creme Dental MPA',
      'Creme Dental Xtra White',
      'Creme Dental Sorriso Brancos',
      'Creme Dental Sorriso Tripla',
    ],
  },
  { id: 2, categoria: 'oral', texto: 'Packs 3un creme dental presentes?' },
  {
    id: 3,
    categoria: 'oral',
    texto: 'Creme dental Tripla Leve+ Pague Menos presente?',
  },
  {
    id: 4,
    categoria: 'oral',
    texto: 'Share de 70% da gôndola de creme dental?',
  },
  { id: 5, categoria: 'oral', texto: 'Enxaguante melancia 500ml presente?' },
  { id: 6, categoria: 'oral', texto: 'Share de 50% da gôndola de enxaguante?' },
  { id: 7, categoria: 'oral', texto: 'Linha premium de escovas presente?' },
  { id: 8, categoria: 'oral', texto: 'Linha infantil de escovas presente?' },
  { id: 9, categoria: 'oral', texto: 'Share de 45% da gôndola de escovas?' },
  {
    id: 10,
    categoria: 'pessoal',
    texto: 'Sabonete Palmolive pack 3un presente?',
  },
  {
    id: 11,
    categoria: 'pessoal',
    texto: 'Sabonete Palmolive pack 6un presente?',
  },
  {
    id: 16,
    categoria: 'pessoal',
    texto: 'Sabonete líquido Palmolive presente?',
  },
  {
    id: 12,
    categoria: 'pessoal',
    texto: 'Sabonete Protex individual/packs presente?',
  },
  { id: 17, categoria: 'pessoal', texto: 'Sabonete líquido Protex presente?' },
  {
    id: 13,
    categoria: 'pessoal',
    texto: 'Share de 35% da gôndola de sabonetes?',
  },
  { id: 14, categoria: 'pessoal', texto: 'Shampoo Palmolive pack presente?' },
  { id: 15, categoria: 'pessoal', texto: 'Shampoo Darling pack presente?' },
  { id: 18, categoria: 'limpeza', texto: 'Pinho Sol 1,75L presente?' },
  { id: 19, categoria: 'limpeza', texto: 'OLA presente?' },
  { id: 20, categoria: 'limpeza', texto: 'AJAX 1L presente?' },
  { id: 21, categoria: 'execucao', texto: 'Possui ponto extra?' },
  {
    id: 22,
    categoria: 'execucao',
    texto: 'Produto lançamento presente no PDV?',
  },
];
