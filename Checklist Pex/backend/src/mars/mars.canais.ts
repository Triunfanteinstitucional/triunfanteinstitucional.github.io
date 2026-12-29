// Extraído programaticamente de MARS_CHOCOLATE_NOVO.html (ver C:Tempmarcas_check)
export interface MarsSecao {
  titulo: string;
  imagem: string;
  pergunta: string;
  itens: string[];
}

export interface MarsCanal {
  id: string;
  nome: string;
  secoes: MarsSecao[];
}

/// mesmo mapeamento título→pergunta_id do sistema legado, para manter as respostas
/// comparáveis entre canais mesmo quando o índice da seção difere.
export function perguntaIdDaSecao(titulo: string): number {
  const limpo = titulo
    .replace(/^[^\w]+/, '')
    .trim()
    .toUpperCase();
  if (limpo.startsWith('CHECK-OUT') || limpo.startsWith('CHECKOUT')) return 1;
  if (limpo.startsWith('PAPA-FILA')) return 2;
  if (
    limpo.startsWith('GÔNDOLA - CHOCOLATE') ||
    limpo.startsWith('GÔNDOLA-CHOCOLATE')
  )
    return 3;
  if (limpo.startsWith('GÔNDOLA - BALAS') || limpo.startsWith('GÔNDOLA-BALAS'))
    return 4;
  if (limpo.startsWith('GÔNDOLA')) return 5;
  return 0;
}

export const MARS_CANAIS: MarsCanal[] = [
  {
    id: 'super10',
    nome: 'Supermercados 10+',
    secoes: [
      {
        titulo: '🛒 CHECK-OUT',
        imagem: '/mars-choco-img-1.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          "M&M'S Amendoim 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
          'SNICKERS Pé de Moleque 42g',
        ],
      },
      {
        titulo: '🍫 GÔNDOLA - CHOCOLATE',
        imagem: '/mars-choco-img-2.png',
        pergunta: 'Mix está completo?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          "M&M'S Amendoim 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
          'SNICKERS Pé de Moleque 42g',
          "M&M'S Chocolate Pouch 132g",
          "M&M'S Amendoim Pouch 132g",
          'SNICKERS Morango 42g',
          'SNICKERS Maracujá 42g',
          'SNICKERS 2 Barras 78g',
          "M&M'S Crispy 35g",
          "M&M'S Crispy Pouch 120g",
          'TWIX Triplo Chocolate 40g',
          'TWIX Original 80g',
        ],
      },
      {
        titulo: '🍬 GÔNDOLA - BALAS',
        imagem: '/mars-choco-img-3.png',
        pergunta: 'Mix está presente?',
        itens: ['SKITTLES Original 38g', 'SKITTLES Original 95g'],
      },
    ],
  },
  {
    id: 'super5a9',
    nome: 'Supermercado Grande 5 a 9',
    secoes: [
      {
        titulo: '🛒 CHECK-OUT',
        imagem: '/mars-choco-img-4.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
        ],
      },
      {
        titulo: '🍫 GÔNDOLA - CHOCOLATE',
        imagem: '/mars-choco-img-5.png',
        pergunta: 'Mix está completo?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
          "M&M'S Chocolate Pouch 132g",
          "M&M'S Amendoim Pouch 132g",
          'SNICKERS Pé de Moleque 42g',
          'SNICKERS Maracujá 42g',
          'SNICKERS Morango 42g',
          'SNICKERS 2 Barras 78g',
          "M&M'S Amendoim 40g",
          "M&M'S Crispy 35g",
          "M&M'S Crispy 120g",
          'TWIX Triplo Chocolate 40g',
          'TWIX Original 80g',
        ],
      },
      {
        titulo: '🍬 GÔNDOLA - BALAS',
        imagem: '/mars-choco-img-6.png',
        pergunta: 'Mix está presente?',
        itens: ['SKITTLES Original 38g', 'SKITTLES Original 95g'],
      },
    ],
  },
  {
    id: 'super1a4',
    nome: 'Supermercado Pequeno 1 a 4',
    secoes: [
      {
        titulo: '🛒 CHECK-OUT',
        imagem: '/mars-choco-img-7.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
        ],
      },
      {
        titulo: '🍫 GÔNDOLA - CHOCOLATE',
        imagem: '/mars-choco-img-8.png',
        pergunta: 'Mix está completo?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
          "M&M'S Chocolate Pouch 132g",
          "M&M'S Amendoim Pouch 132g",
          'SNICKERS Pé de Moleque 42g',
          'SNICKERS Morango 42g',
          'SNICKERS Maracujá 42g',
          'SNICKERS 2 Barras 78g',
          "M&M'S Amendoim 40g",
          "M&M'S Crispy Pouch 120g",
        ],
      },
      {
        titulo: '🍬 GÔNDOLA - BALAS',
        imagem: '/mars-choco-img-9.png',
        pergunta: 'Mix está presente?',
        itens: ['SKITTLES Original 38g'],
      },
    ],
  },
  {
    id: 'pmg',
    nome: 'Departamento e Variedades M/G',
    secoes: [
      {
        titulo: '🛒 CHECKOUT (BALCÃO)',
        imagem: '/mars-choco-img-10.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          "M&M'S Amendoim 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
          'SNICKERS Pé de Moleque 42g',
        ],
      },
      {
        titulo: '👨‍👩‍👧‍👦 PAPA-FILA',
        imagem: '/mars-choco-img-11.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          "M&M'S Amendoim 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
          'SNICKERS Pé de Moleque 42g',
        ],
      },
      {
        titulo: '🍫 GÔNDOLA - CHOCOLATE',
        imagem: '/mars-choco-img-12.png',
        pergunta: 'Mix está completo?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          "M&M'S Amendoim 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
          'SNICKERS Pé de Moleque 42g',
          "M&M'S Chocolate Pouch 132g",
          "M&M'S Amendoim Pouch 132g",
          'SNICKERS Morango 42g',
          'SNICKERS Maracujá 42g',
          'SNICKERS 2 Barras 78g',
          "M&M'S Crispy 35g",
          "M&M'S Crispy Pouch 120g",
          'TWIX Triplo Chocolate 40g',
          'TWIX Original 80g',
        ],
      },
      {
        titulo: '🍬 GÔNDOLA - BALAS',
        imagem: '/mars-choco-img-13.png',
        pergunta: 'Mix está presente?',
        itens: ['SKITTLES Original 38g', 'SKITTLES Original 95g'],
      },
    ],
  },
  {
    id: 'atacado',
    nome: 'Atacado Doceiro',
    secoes: [
      {
        titulo: '🛒 CHECK-OUT',
        imagem: '/mars-choco-img-14.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
          'SNICKERS Pé de Moleque 42g',
        ],
      },
      {
        titulo: '🍫 GÔNDOLA - CHOCOLATE',
        imagem: '/mars-choco-img-15.png',
        pergunta: 'Mix está completo?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
          'SNICKERS Pé de Moleque 42g',
          "M&M'S Chocolate Pouch 132g",
          "M&M'S Amendoim Pouch 132g",
          "M&M'S Chocolate 850g",
          'TWIX 15g (Display Fechado)',
          'SNICKERS Morango 42g',
          'SNICKERS Maracujá 42g',
          'SNICKERS 2 Barras 78g',
          "M&M'S Amendoim 40g",
          "M&M'S Crispy 35g",
          "M&M'S Crispy Pouch 120g",
          'TWIX Triplo Chocolate 40g',
        ],
      },
      {
        titulo: '🍬 GÔNDOLA - BALAS',
        imagem: '/mars-choco-img-16.png',
        pergunta: 'Mix está presente?',
        itens: ['SKITTLES Original 38g', 'SKITTLES Original 95g'],
      },
    ],
  },
  {
    id: 'farma',
    nome: 'Farmácia',
    secoes: [
      {
        titulo: '🛒 CHECK-OUT',
        imagem: '/mars-choco-img-17.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
        ],
      },
      {
        titulo: '🍫 GÔNDOLA - CHOCOLATE',
        imagem: '/mars-choco-img-18.png',
        pergunta: 'Mix está completo?',
        itens: [
          "M&M'S Chocolate Pouch 132g",
          "M&M'S Amendoim Pouch 132g",
          'SKITTLES Original 38g',
        ],
      },
    ],
  },
  {
    id: 'conv',
    nome: 'Conveniência Postos de Gasolina',
    secoes: [
      {
        titulo: '🛒 CHECK-OUT',
        imagem: '/mars-choco-img-19.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
        ],
      },
      {
        titulo: '🍫 GÔNDOLA',
        imagem: '/mars-choco-img-20.png',
        pergunta: 'Mix está completo?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          'SNICKERS Original 45g',
          "M&M'S Chocolate Pouch 132g",
          'SNICKERS Pé de Moleque 42g',
          "M&M'S Amendoim 40g",
          "M&M'S Amendoim Pouch 132g",
          'SKITTLES Original 38g',
        ],
      },
    ],
  },
  {
    id: 'padaria',
    nome: 'Padaria',
    secoes: [
      {
        titulo: '🛒 CHECK-OUT',
        imagem: '/mars-choco-img-21.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
          'SNICKERS Dark 42g',
        ],
      },
      {
        titulo: '🍫 GÔNDOLA',
        imagem: '/mars-choco-img-22.png',
        pergunta: 'Mix está completo?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          'SNICKERS Original 45g',
          "M&M'S Chocolate Pouch 132g",
          'SNICKERS Pé de Moleque 42g',
          "M&M'S Amendoim 40g",
          "M&M'S Amendoim Pouch 132g",
          'SKITTLES Original 38g',
        ],
      },
    ],
  },
  {
    id: 'trad',
    nome: 'Trad. Clientes Menores',
    secoes: [
      {
        titulo: '🛒 CHECK-OUT',
        imagem: '/mars-choco-img-23.png',
        pergunta: 'Mix está correto?',
        itens: [
          "M&M'S Chocolate Tubo 30g",
          "M&M'S Chocolate 40g",
          'TWIX Original 40g',
          'SNICKERS Original 45g',
          'SNICKERS Branco 42g',
        ],
      },
    ],
  },
];
