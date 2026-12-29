// Extraído programaticamente de checklist-redbull.html
export interface RedBullProduto {
  nome: string;
  img: string;
}
export const REDBULL_PRODUTOS: Record<string, RedBullProduto> = {
  ed250: {
    nome: 'Red Bull Original 250ml',
    img: 'https://drogal.vtexassets.com/arquivos/ids/264251-800-600',
  },
  tropical250: {
    nome: 'Red Bull Tropical Edition 250ml',
    img: 'https://drogal.vtexassets.com/arquivos/ids/264267-800-600',
  },
  amora250: {
    nome: 'Red Bull Amora Edition 250ml',
    img: 'https://drogal.vtexassets.com/arquivos/ids/264238-800-600',
  },
  cereja250: {
    nome: 'Red Bull Cereja Edition 250ml',
    img: '/redbull/cereja250.jpg',
  },
  maracuja250: {
    nome: 'Red Bull Maracujá e Melão Edition 250ml',
    img: '/redbull/maracuja250.jpg',
  },
  melancia250: {
    nome: 'Red Bull Melancia Edition 250ml',
    img: 'https://drogal.vtexassets.com/arquivos/ids/264259-800-600',
  },
  pessego250: {
    nome: 'Red Bull Pêssego Edition 250ml',
    img: 'https://drogal.vtexassets.com/arquivos/ids/268690-800-600',
  },
  pomelo250: {
    nome: 'Red Bull Pomelo Edition 250ml',
    img: 'https://drogal.vtexassets.com/arquivos/ids/264247-800-600',
  },
  sf250: {
    nome: 'Red Bull Sem Açúcar 250ml',
    img: 'https://drogariaspacheco.vteximg.com.br/arquivos/ids/1372935-500-500/126365---Energetico-Red-Bull-Sugarfree-250ml_0004_611269101713_1.png.png',
  },
  ed355: {
    nome: 'Red Bull Original 355ml',
    img: 'https://drogal.vtexassets.com/arquivos/ids/268689-800-600',
  },
  sf355: {
    nome: 'Red Bull Sem Açúcar 355ml',
    img: 'https://drogariaspacheco.vteximg.com.br/arquivos/ids/1372951-500-500/754064---Energetico--Red--Bull--Energy--Drink--sem--Acucar--355ml_0004_9002490243678_1.png.png',
  },
  ed473: {
    nome: 'Red Bull Original 473ml',
    img: 'https://drogariaspacheco.vteximg.com.br/arquivos/ids/1372940-500-500/454230---energetico-red-bull-drink-473ml_0005_9002490214166_1.png.png',
  },
};

export interface RedBullCanal {
  id: string;
  nome: string;
  emoji: string;
  fixos: string[];
  coringa: string[];
}
export const REDBULL_CANAIS: RedBullCanal[] = [
  {
    id: 'as_moderno',
    nome: 'AS Moderno',
    emoji: '🏦',
    fixos: [
      'ed250',
      'tropical250',
      'amora250',
      'cereja250',
      'maracuja250',
      'melancia250',
      'sf250',
      'ed355',
      'sf355',
      'ed473',
    ],
    coringa: ['pessego250', 'pomelo250'],
  },
  {
    id: 'as_outros',
    nome: 'AS Outros',
    emoji: '🏪',
    fixos: [
      'ed250',
      'tropical250',
      'amora250',
      'maracuja250',
      'melancia250',
      'sf250',
    ],
    coringa: ['pessego250', 'pomelo250'],
  },
  {
    id: 'cash_carry',
    nome: 'Cash & Carry',
    emoji: '🛒',
    fixos: [
      'ed250',
      'tropical250',
      'amora250',
      'cereja250',
      'maracuja250',
      'melancia250',
      'sf250',
      'ed355',
      'sf355',
      'ed473',
    ],
    coringa: ['pessego250', 'pomelo250'],
  },
  {
    id: 'cstore_band',
    nome: 'C-Store Bandeirada',
    emoji: '⛽',
    fixos: [
      'ed250',
      'tropical250',
      'amora250',
      'maracuja250',
      'sf250',
      'ed355',
      'sf355',
      'ed473',
    ],
    coringa: ['pessego250', 'pomelo250'],
  },
  {
    id: 'cstore_branca',
    nome: 'C-Store Branca',
    emoji: '🏪',
    fixos: [
      'ed250',
      'tropical250',
      'amora250',
      'maracuja250',
      'melancia250',
      'sf250',
      'ed355',
      'sf355',
      'ed473',
    ],
    coringa: ['pessego250', 'pomelo250'],
  },
  {
    id: 'dwt_on',
    nome: 'DWT + ON',
    emoji: '🍸',
    fixos: ['ed250', 'tropical250', 'amora250', 'sf250'],
    coringa: ['pessego250', 'pomelo250'],
  },
  {
    id: 'ecomm',
    nome: 'E-commerce',
    emoji: '💻',
    fixos: [
      'ed250',
      'tropical250',
      'amora250',
      'cereja250',
      'maracuja250',
      'melancia250',
      'sf250',
      'ed355',
      'sf355',
      'ed473',
    ],
    coringa: ['pessego250', 'pomelo250'],
  },
  {
    id: 'farma',
    nome: 'Farma',
    emoji: '💊',
    fixos: ['ed250', 'tropical250', 'melancia250', 'sf250'],
    coringa: ['pessego250', 'pomelo250'],
  },
  {
    id: 'rka_cc',
    nome: 'RKA Cash & Carry',
    emoji: '🏢',
    fixos: [
      'ed250',
      'tropical250',
      'amora250',
      'cereja250',
      'maracuja250',
      'melancia250',
      'sf250',
      'ed355',
      'sf355',
      'ed473',
    ],
    coringa: ['pessego250', 'pomelo250'],
  },
  {
    id: 'rka_retail',
    nome: 'RKA Retail',
    emoji: '💵',
    fixos: [
      'ed250',
      'tropical250',
      'amora250',
      'cereja250',
      'maracuja250',
      'melancia250',
      'sf250',
      'ed355',
      'sf355',
      'ed473',
    ],
    coringa: ['pessego250', 'pomelo250'],
  },
];
