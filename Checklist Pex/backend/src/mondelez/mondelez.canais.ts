// Estrutura consolidada a partir de checklist-mondelez.html (4 canais com formatos
// distintos entre si — Super P é por categoria/tier, os demais são por seção).
export interface MondelezItem {
  nome: string;
  nivel: 'prioritario' | 'inovacao' | 'recomendado';
}

/// Regiões da Mondelez — mesmas da calculadora de espaço do frontend
/// (frontend/src/constants/mondelezEspaco.ts).
export type Regiao =
  | 'NORTE E NORDESTE'
  | 'MG/ES/INT. RJ'
  | 'GRANDE RJ'
  | 'GRANDE SP'
  | 'INTERIOR SP'
  | 'SUL'
  | 'CENTRO-OESTE';

/// Região Mondelez de cada filial que atende Mondelez.
export const REGIAO_DA_FILIAL: Record<string, Regiao> = {
  TBE: 'SUL',
  TCG: 'CENTRO-OESTE',
  TSJ: 'INTERIOR SP',
};

/// O que muda na seção para uma região (o resto vem da seção base).
type VarianteRegiao = Partial<
  Pick<MondelezSecao, 'itens' | 'imagemMix' | 'imagemExecucao' | 'imagemEspaco'>
>;

export interface MondelezSecao {
  titulo: string;
  itens: MondelezItem[];
  /// seções tipo "Planograma" não têm itens, só a pergunta SIM/NÃO
  pergunta: string;
  imagemMix?: string;
  imagemExecucao?: string;
  imagemEspaco?: string;
  perguntaExecucao?: string;
  perguntaEspaco?: string;
  /// lista e imagens próprias de algumas regiões (guia traz uma página por região)
  porRegiao?: Partial<Record<Regiao, VarianteRegiao>>;
  /// se definido, a seção só aparece nessas regiões
  somenteRegioes?: Regiao[];
  /// com SIM na pergunta, pede produto e local de cada ponto extra
  pontosExtras?: { quantidade: number; produtos: string[]; locais: string[] };
}

export interface MondelezCanal {
  id: string;
  nome: string;
  secoes: MondelezSecao[];
}

function tier(nome: string, nivel: MondelezItem['nivel']): MondelezItem {
  return { nome, nivel };
}

function prio(itens: string[]): MondelezItem[] {
  return itens.map((n) => tier(n, 'prioritario'));
}

/// Bebidas em pó: os prioritários mudam por região. Nas regiões com Clight
/// Laranja entre os prioritários, Tang Limão desce para o recomendado, e vice-versa.
function bebidas(tangPrio: string[], clightLaranjaPrio: boolean): MondelezItem[] {
  const prioritarios = tangPrio.map((sabor) => `Tang ${sabor}`);
  if (clightLaranjaPrio) prioritarios.push('Clight Laranja');
  return [
    ...prio(prioritarios),
    ...['Tang Moana Joia da Ilha', 'Clight Pink Lemonade'].map((n) =>
      tier(n, 'inovacao'),
    ),
    ...[
      clightLaranjaPrio ? 'Tang Limão' : null,
      'Tang Laranja Docinha',
      'Tang Tangerina',
      'Tang Manga',
      clightLaranjaPrio ? null : 'Clight Laranja',
      'Clight Limonada',
      'Fresh Laranja',
      'Fresh Uva',
      'Fresh Maracujá',
      'Fresh Morango',
      'Fresh Limão',
      'Clight Maracujá',
      'Fresh Abacaxi',
      'Clight Morango',
    ]
      .filter((n): n is string => n !== null)
      .map((n) => tier(n, 'recomendado')),
  ];
}

/// Indep — prioritários de chocolates na ordem de exposição de cada região.
const CHOCO_INDEP = {
  sul: ['Vbox Favoritos 250g', 'Bis ao Leite 100,8g', 'Bis Branco 100,8g', 'Laka 80g', 'Lacta Ouro Branco 98g', 'Lacta ao Leite 80g'],
  centroOeste: ['Vbox Favoritos 250g', 'Laka 80g', 'Lacta Ouro Branco 98g', 'Lacta ao Leite 80g', 'Bis ao Leite 100,8g', 'Bis Branco 100,8g'],
  interiorSp: ['Vbox Favoritos 250g', 'Bis ao Leite 100,8g', 'Laka 80g', 'Lacta Ouro Branco 98g', 'Lacta ao Leite 80g', 'Bis Branco 100,8g'],
  grandeRj: ['Bis ao Leite 100,8g', 'Vbox Favoritos 250g', 'Laka 80g', 'Lacta Ouro Branco 98g', 'Lacta ao Leite 80g', 'Bis Branco 100,8g'],
};

function chocolatesIndep(prioritarios: string[]): MondelezItem[] {
  return [
    ...['Bombom Oreo', 'Vbox Favoritos 130g', 'Lacta 50g', 'Bis 10 ao Leite', 'Bis 10 Branco'].map((n) =>
      tier(n, 'inovacao'),
    ),
    ...prio(prioritarios),
    ...[
      'Diamante Negro 80g',
      'Lacta Recheado Oreo 90g',
      'Bis Xtra ao Leite',
      'Laka Oreo 80g',
      'Vbox Sonho e Ouro',
      'Lacta Sonho de Valsa 98g',
      'Lacta Intense Mix de Nuts',
      'Lacta Intense 70%',
      'Lacta Intense 60%',
      'Amandita',
      'Shot 80g',
      'Lacta Intense Nuts Avelã e Crocante',
    ].map((n) => tier(n, 'recomendado')),
  ];
}

/// Pergunta final de todo checklist: a Mondelez cobra 2 pontos extras dos
/// produtos foco (guia Super P, "Prioridades" de ponto extra — Total Brasil).
const PONTO_EXTRA_FOCO: MondelezSecao = {
  titulo: 'PONTO EXTRA',
  pergunta:
    'Existem 2 pontos extras dos produtos foco (1º chocolates Lacta, 2º biscoitos Oreo/Club Social ou Tang/Clight)?',
  imagemMix: '/mondelez/ponto-extra-foco.png',
  itens: [],
  pontosExtras: {
    quantidade: 2,
    produtos: ['Chocolates Lacta', 'Oreo', 'Club Social', 'Tang/Clight'],
    locais: ['Ilha', 'Terminal', 'Ponta de gôndola', 'Display'],
  },
};

export const MONDELEZ_CANAIS: MondelezCanal[] = [
  {
    id: 'superp',
    nome: 'Super P',
    secoes: [
      {
        titulo: 'CHECK-OUT',
        pergunta: 'Sortimento prioritário está presentes no Check-out?',
        imagemMix: '/mondelez/foto-1.png',
        perguntaExecucao: 'Check-out segue o planograma da Mondelez?',
        imagemExecucao: '/mondelez/checkout-planograma.png',
        itens: [
          ...prio([
            'Trident Menta 5un',
            'Bombom Ouro Branco',
            'Bis Xtra Ao Leite 45g',
            'Trident Hortelã 5un',
            'Trident Melancia 5un',
            'Trident Tutti Frutti 5un',
            'Bombom Sonho de Valsa',
            'Bis Xtra Oreo 45g',
            'Halls Extra Forte',
            'Trident Garrafa Melancia Mint',
            '5Stars',
            'Trident Morango 5un',
            'Trident Garrafa Spermint',
            'Trident Max Hortelã',
            'Mini Oreo 35g',
            'Halls Cereja',
            'Chocolate Laka 20g',
            'Chocolate Lacta Ao Leite 20g',
            'Chocolate Diamente Negro 20g',
            'Bombom Oreo',
          ]),
          tier('Trident Garrafa Citrus Mix', 'inovacao'),
          tier('Trident Garrafa Acid Berry', 'inovacao'),
          tier('Halls Blueberry', 'inovacao'),
          tier('Halls Laranja', 'inovacao'),
          ...[
            'Halls Menta',
            'Halls Morango',
            'Oreo 18g',
            'Chocolate Lacta ao Leite 28g',
            'Chocolate Diamante Negro 28g',
            'Bis Xtra Branco',
            'Bis Xtra Black',
            'Stick Ouro Branco',
            'Stick Sonho de Valsa',
            'Trident Canela 5un',
            'Trident Garrafa Peppermint',
            'Trident Max Bluebarry',
            'Trident Max Cool Raspberry',
            'Trident Menta 14un',
            'Trident Melancia 14un',
            'Trident Blueberry 14un',
            'Trident Tutti Frutti 14un',
            'Trident Intense 5un',
          ].map((n) => tier(n, 'recomendado')),
        ],
      },
      {
        titulo: 'CHOCOLATES',
        pergunta: 'Sortimento prioritário está presente no ponto natural?',
        perguntaExecucao:
          'Ponto natural segue a ordem de execução de chocolates?',
        perguntaEspaco:
          'Espaço do ponto natural está conforme solicitado pela Mondelez?',
        imagemMix: '/mondelez/foto-2.png',
        imagemExecucao: '/mondelez/foto-3.png',
        imagemEspaco: '/mondelez/foto-4.png',
        itens: [
          ...prio([
            'Bis ao Leite 100,8g',
            'Caixa de Variedades 250g',
            'Bis Branco 100,8g',
            'Chocolate Diamante Negro 80g',
            'Chocolate Lacta ao Leite 80g',
            'Chocolate Lacta Ouro Branco 98g',
            'Chocolate Laka 80g',
            'Chocolate Laka Oreo 80g',
          ]),
          ...[
            'Chocolate Lacta ao Leite 50g',
            'Chocolate Laka 50g',
            'Chocolate Shot Branco 50g',
            'Bis Limão',
          ].map((n) => tier(n, 'inovacao')),
          ...[
            'Bis Xtra ao Leite',
            'Bis Xtra Oreo',
            'Bis Xtra Laka 45g',
            'Chocolate Shot 80g',
            'Chocolate Lacta Recheado Oreo 90g',
            'Chocolate Lacta Sonho de Valsa 98g',
            'VBOX Sonho de Valsa e Ouro Branco',
            'Lacta Intense Mix de Nuts',
            'Lacta Intense 70%',
            'Lacta Intense 60%',
            'Lacta Intense 40%',
            'Lacta Intense 60% Café',
            'Lacta Intense Avelã e Crocante',
            'Lacta Intense Amêndoa e Framboesa',
            'Lacta Intense Amêndoa e Caramelo',
            'Amandita',
            '5Stars',
            'Bis Black 100g',
            'Bis Oreo 100g',
          ].map((n) => tier(n, 'recomendado')),
        ],
      },
      {
        titulo: 'BISCOITOS',
        pergunta: 'Sortimento prioritário está presente no ponto natural?',
        perguntaExecucao:
          'Ponto natural segue a ordem de execução dos biscoitos?',
        perguntaEspaco:
          'Espaço do ponto natural está conforme solicitado pela Mondelez?',
        imagemMix: '/mondelez/foto-5.png',
        imagemExecucao: '/mondelez/foto-6.png',
        imagemEspaco: '/mondelez/foto-7.png',
        itens: [
          ...prio([
            'Club Social Original 144g',
            'Oreo Baunilha 90g',
            'Club Social Recheado Queijo Tomate Manj.',
            'Club Social Pizza 144g',
            'Club Social Integral 144g',
            'Club Social Presunto 144g',
            'Oreo Morango 90g',
            'Oreo Chocolate 90g',
            'Oreo Multipack 144g',
          ]),
          ...['Club Social Cebola Caramelizada', 'Club Social Pão de Alho'].map(
            (n) => tier(n, 'inovacao'),
          ),
          ...[
            'Oreo 36g',
            'Trakinas Chocolate',
            'Trakinas Morango',
            'Trakinas Meio a Meio Choco Branco e Preto',
            'Trakinas Meio a Meio Choco e Morango',
            'Trakinas Tutti Frutti',
            'Trakinas Torta de Limão',
            'Cookie Recheado Lacta 80g',
            'Cookie Lacta',
            'Cookie Laka',
            'Belvita Leite e Aveia',
            'Belvita Cacau e Cereais',
            'Belvita Maçã e Canela',
            'Belvita Mel e Cacau',
            'Club Social Recheado Requeijão',
            'Club Social Mix de Queijos',
            'Club Social Cebola e Sour Cream',
            'Club Social Bacon e Provolone',
          ].map((n) => tier(n, 'recomendado')),
        ],
      },
      {
        titulo: 'BALAS & GOMAS',
        pergunta: 'Sortimento prioritário está presente no ponto natural?',
        perguntaExecucao:
          'Ponto natural segue a ordem de execução das balas e gomas?',
        perguntaEspaco:
          'Espaço do ponto natural está conforme solicitado pela Mondelez?',
        imagemMix: '/mondelez/foto-8.png',
        imagemExecucao: '/mondelez/foto-9.png',
        imagemEspaco: '/mondelez/foto-10.png',
        itens: [
          ...prio(['Trident Bag Menta', 'Halls Bag Extra Forte']),
          ...[
            'Trident Bag Hortelã',
            'Trident Bag Tutti Frutti',
            'Trident Bag Melancia',
            'Trident Bag Morango',
            'Halls Bag Cereja',
            'Halls Bag Menta',
            'Halls Bag Morango',
          ].map((n) => tier(n, 'recomendado')),
        ],
      },
      {
        titulo: 'BEBIDAS EM PÓ',
        pergunta: 'Sortimento prioritário está presente no ponto natural?',
        perguntaExecucao:
          'Ponto natural segue a ordem de execução das bebidas em pó?',
        perguntaEspaco:
          'Espaço do ponto natural está conforme solicitado pela Mondelez?',
        imagemMix: '/mondelez/bebidas-sortimento-sul.png',
        imagemExecucao: '/mondelez/foto-12.png',
        imagemEspaco: '/mondelez/foto-13.png',
        itens: bebidas(['Laranja', 'Abacaxi', 'Uva', 'Maracujá', 'Morango'], true),
        porRegiao: {
          SUL: {
            imagemMix: '/mondelez/bebidas-sortimento-sul.png',
            itens: bebidas(['Laranja', 'Abacaxi', 'Uva', 'Maracujá', 'Morango'], true),
          },
          'GRANDE SP': {
            imagemMix: '/mondelez/bebidas-sortimento-grande-sp.png',
            itens: bebidas(['Uva', 'Laranja', 'Abacaxi', 'Maracujá', 'Morango'], true),
          },
          'INTERIOR SP': {
            imagemMix: '/mondelez/bebidas-sortimento-interior-sp.png',
            itens: bebidas(['Laranja', 'Uva', 'Abacaxi', 'Maracujá', 'Morango'], true),
          },
          'CENTRO-OESTE': {
            imagemMix: '/mondelez/bebidas-sortimento-centro-oeste.png',
            itens: bebidas(['Laranja', 'Uva', 'Abacaxi', 'Limão', 'Maracujá', 'Morango'], false),
          },
          'GRANDE RJ': {
            imagemMix: '/mondelez/bebidas-sortimento-grande-rj.png',
            itens: bebidas(['Maracujá', 'Uva', 'Laranja', 'Limão', 'Abacaxi', 'Morango'], false),
          },
          'MG/ES/INT. RJ': {
            imagemMix: '/mondelez/bebidas-sortimento-mg-es-int-rj.png',
            itens: bebidas(['Uva', 'Laranja', 'Maracujá', 'Limão', 'Morango', 'Abacaxi'], false),
          },
          'NORTE E NORDESTE': {
            imagemMix: '/mondelez/bebidas-sortimento-norte-nordeste.png',
            imagemExecucao: '/mondelez/bebidas-planograma-norte-nordeste.png',
            itens: bebidas(['Maracujá', 'Laranja', 'Uva', 'Morango', 'Limão', 'Abacaxi'], false),
          },
        },
      },
      {
        titulo: 'SALGADINHOS',
        somenteRegioes: ['SUL', 'GRANDE SP', 'INTERIOR SP'],
        pergunta: 'Sortimento está presente no ponto natural?',
        perguntaExecucao:
          'Ponto natural segue a ordem de execução dos salgadinhos?',
        imagemMix: '/mondelez/foto-14.png',
        imagemExecucao: '/mondelez/foto-15.png',
        itens: [
          'Club Social Snack Churras na Brasa 115g',
          'Club Social Snack Cebola e Salsa 115g',
          'Club Social Snack Queijo Parmesão 115g',
          'Club Social Snack Churras na Brasa 68g',
          'Club Social Snack Cebola e Salsa 68g',
          'Club Social Snack Queijo Parmesão 68g',
          'Club Social Snack American Barbecue 68g',
          'Club Social Snack Pizza 68g',
        ].map((n) => tier(n, 'recomendado')),
      },
      {
        titulo: 'SOBREMESAS',
        pergunta: 'Sortimento está presente no ponto natural?',
        perguntaExecucao:
          'Ponto natural segue a ordem de execução das sobremesas?',
        imagemMix: '/mondelez/foto-16.png',
        imagemExecucao: '/mondelez/foto-17.png',
        itens: [
          'Gelatinha Royal Morango',
          'Gelatina Sem Sabor Incolor',
          'Fermento Royal 100g',
        ].map((n) => tier(n, 'recomendado')),
      },
      PONTO_EXTRA_FOCO,
    ],
  },
  {
    id: '7days',
    nome: '7 Days',
    secoes: [
      { titulo: 'CHECK-OUT', imagemMix: '/mondelez/7days-checkout.png' },
      {
        titulo: 'PONTO NATURAL',
        imagemMix: '/mondelez/7days-ponto-natural.png',
      },
      {
        titulo: 'DUPLA EXPOSIÇÃO',
        imagemMix: '/mondelez/7days-dupla-exposicao.png',
      },
      { titulo: 'PONTO EXTRA', imagemMix: '/mondelez/7days-ponto-extra.png' },
    ].map(({ titulo, imagemMix }) => ({
      titulo,
      pergunta: `${titulo} está correto?`,
      imagemMix,
      itens: prio([
        'Chocolate ao leite Lacta',
        'Chocolate branco Laka',
        'Morango',
      ]),
    })),
  },
  {
    id: 'bares',
    nome: 'Bares',
    secoes: [
      {
        titulo: 'SORTIMENTO GOMAS E BALAS',
        pergunta: 'Sortimento está correto?',
        imagemMix: '/mondelez/bares-gomas-balas.png',
        itens: prio([
          'Trident Garrafa Citrus Mix',
          'Trident Garrafa Acid Berry',
          'Halls Blueberry',
          'Trident Garrafa Spearmint',
          'Trident Garrafa Peppermint',
          'Trident Garrafa Melancia Mint',
          'Trident Garrafa Morango Lime',
          'Trident 14s xSenses Intense',
          'Trident 14s xSenses Menta',
          'Trident 14s xSenses Blueberry',
          'Trident 14s xSenses Melancia',
          'Trident 14s xSenses Tutti Frutti',
          'Trident Max Hortela',
          'Trident Max Blueberry',
          'Trident Max Raspberry',
          'Trident 5s Menta',
          'Trident 5s Hortela',
          'Trident 5s Melancia',
          'Trident 5s Tutti Frutti',
          'Trident 5s Morango',
          'Trident 5s Canela',
          'Trident 5s xSenses Intense',
          'Trident 5s xSenses Herbal',
          'Trident 5s xSenses Acid Berry',
          'Trident 5s xSenses Cereja',
          'Chiclets Hortela display',
          'Chiclets Tutti Frutti display',
          'Bubbaloo Morango display',
          'Bubbaloo Tutti Frutti display',
          'Bubbaloo Uva display',
          'Bubbaloo Hortela display',
          'Halls Extra Forte',
          'Halls Menta',
          'Halls Mentol',
          'Halls Cereja',
          'Halls Melancia',
          'Halls Morango',
          'Halls Uva Verde',
          'Bala Macia Bubbaloo 75g Morango',
          'Bala Macia Bubbaloo 75g Tutti Frutti',
          'Bala Macia Bubbaloo 75g Mix',
        ]),
      },
      {
        titulo: 'SORTIMENTO DE CHOCOLATES',
        pergunta: 'Sortimento está correto?',
        imagemMix: '/mondelez/bares-chocolates.png',
        itens: prio([
          'Bis Xtra Ao Leite',
          'Bis Xtra Laka',
          'Bis Xtra Black',
          '5Stars',
          'Stick Sonho de Valsa',
          'Stick Ouro Branco',
          'Bombom Oreo',
          'Bombom Sonho de Valsa',
          'Bombom Ouro Branco',
          'Lacta Ao Leite 28g',
          'Diamante Negro 28g',
          'Laka 28g',
          'Lacta Ao Leite 20g',
          'Laka 20g',
          'Diamante Negro 20g',
          'Mini Oreo 35g',
        ]),
      },
      {
        titulo: 'PLANOGRAMA',
        pergunta: 'Planograma está conforme?',
        imagemMix: '/mondelez/bares-planograma.png',
        itens: [],
      },
      PONTO_EXTRA_FOCO,
    ],
  },
  {
    id: 'indep',
    nome: 'Indep',
    secoes: [
      {
        titulo: 'CHECK-OUT',
        pergunta: 'Mix está correto?',
        imagemMix: '/mondelez/indep-1-checkout.png',
        perguntaExecucao: 'Check-out segue o planograma da Mondelez?',
        imagemExecucao: '/mondelez/indep-checkout-planograma.png',
        itens: [
          ...[
            'Trident Garrafa Citrus Mix',
            'Trident Garrafa Acid Berry',
            'Halls Blueberry',
            'Halls Laranja',
          ].map((n) => tier(n, 'inovacao')),
          ...prio([
            'Trident Menta 5uni',
            'Trident Hortelã 5uni',
            'Trident Melancia 5uni',
            'Halls Extra Forte',
            'Trident Morango 5uni',
            'Halls Morango',
            'Halls Menta',
            'Mini Oreo 35g',
            'Trident Garrafa Spearmint',
            'Trident Garrafa Melancia Mint',
            'Bombom Ouro Branco',
            'Laka 20g',
            'Lacta ao Leite 20g',
            'Bombom Sonho de Valsa',
            'Bis Xtra ao Leite',
            'Bis Xtra Oreo',
            'Bombom Oreo',
          ]),
          ...[
            'Trident Tutti Fruti 5uni',
            'Halls Cereja',
            'Lacta ao Leite 28g',
            'Oreo Baunilha 18g',
            'Stick Ouro Branco',
            'Trident Canela 5uni',
            'Stick Sonho de Valsa',
            'Trident Garrafa Peppermint',
            'Laka 28g',
            'Diamante Negro 28g',
            'Halls Melancia',
            'Trident Menta 14uni',
            'Trident Intense 14uni',
            'Trident Intense 5uni',
            'Trident Max Hortelã 5uni',
            'Trident Max Cool Raspberry',
            'Trident Melancia 14uni',
            'Bis Xtra Black',
          ].map((n) => tier(n, 'recomendado')),
        ],
      },
      {
        titulo: 'SORTIMENTO DE CHOCOLATES',
        pergunta: 'Sortimento está correto?',
        imagemMix: '/mondelez/indep-chocolates-sul.png',
        itens: chocolatesIndep(CHOCO_INDEP.sul),
        // mesmos itens em todas as regiões; muda a ordem de prioridade e a página do guia
        porRegiao: {
          SUL: {
            imagemMix: '/mondelez/indep-chocolates-sul.png',
            itens: chocolatesIndep(CHOCO_INDEP.sul),
          },
          'CENTRO-OESTE': {
            imagemMix: '/mondelez/indep-chocolates-centro-oeste.png',
            itens: chocolatesIndep(CHOCO_INDEP.centroOeste),
          },
          'INTERIOR SP': {
            imagemMix: '/mondelez/indep-chocolates-interior-sp.png',
            itens: chocolatesIndep(CHOCO_INDEP.interiorSp),
          },
          'GRANDE SP': {
            imagemMix: '/mondelez/indep-chocolates-grande-sp.png',
            itens: chocolatesIndep(CHOCO_INDEP.sul),
          },
          'GRANDE RJ': {
            imagemMix: '/mondelez/indep-chocolates-grande-rj.png',
            itens: chocolatesIndep(CHOCO_INDEP.grandeRj),
          },
          'MG/ES/INT. RJ': {
            imagemMix: '/mondelez/indep-chocolates-mg-es-int-rj.png',
            itens: chocolatesIndep(CHOCO_INDEP.sul),
          },
          'NORTE E NORDESTE': {
            imagemMix: '/mondelez/indep-chocolates-norte-nordeste.png',
            itens: chocolatesIndep(CHOCO_INDEP.interiorSp),
          },
        },
      },
      {
        titulo: 'PLANOGRAMA',
        pergunta: 'Planograma de chocolates está conforme?',
        imagemMix: '/mondelez/indep-3-planograma.png',
        itens: [],
      },
      PONTO_EXTRA_FOCO,
    ],
  },
];

/// Canais com as seções resolvidas para a região da filial: aplica a variante
/// da região e tira as seções que não valem nela. Filial sem região → base.
export function canaisDaFilial(filial?: string): MondelezCanal[] {
  const regiao = filial ? REGIAO_DA_FILIAL[filial] : undefined;
  if (!regiao) return MONDELEZ_CANAIS;
  return MONDELEZ_CANAIS.map((canal) => ({
    ...canal,
    secoes: canal.secoes
      .filter((s) => !s.somenteRegioes || s.somenteRegioes.includes(regiao))
      .map(({ porRegiao, somenteRegioes, ...base }) => ({
        ...base,
        ...porRegiao?.[regiao],
      })),
  }));
}
