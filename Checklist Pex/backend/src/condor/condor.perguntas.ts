export interface CondorPergunta {
  id: number;
  texto: string;
  pts: number;
}

export interface CondorMixOpcao {
  id: number;
  label: string;
}

export interface CondorCategoria {
  id: string;
  nome: string;
  perguntas: CondorPergunta[];
  pontoExtra: CondorPergunta;
  mixOpcoes: CondorMixOpcao[];
  espacoGondola: { label: string; pts: number };
  clipStrip: {
    labels: [string, string, string];
    pts: [number, number, number];
  };
}

export const CONDOR_CATEGORIAS: CondorCategoria[] = [
  {
    id: 'limpeza',
    nome: '🧹 Limpeza',
    perguntas: [
      {
        id: 1,
        texto:
          'Todos os produtos Condor da categoria Limpeza estão com preço visível e corretos?',
        pts: 20,
      },
      {
        id: 2,
        texto:
          'As VASSOURAS estão expostas e organizadas conforme o planejograma vigente de Condor?',
        pts: 20,
      },
      {
        id: 3,
        texto:
          'Posicionamento estratégico: as VASSOURAS estão na altura do olho do cliente e/ou verticalizadas?',
        pts: 10,
      },
      {
        id: 5,
        texto:
          'Organização da gôndola: produtos agrupados, alinhados, bloqueados, sem lacunas nem sobreposição?',
        pts: 20,
      },
      {
        id: 6,
        texto:
          'Limpeza da gôndola: livre de poeira, resíduo ou sujeiras aparentes?',
        pts: 0,
      },
    ],
    pontoExtra: { id: 4, texto: 'Possui Ponto Extra?', pts: 40 },
    mixOpcoes: [
      { id: 101, label: 'Vassoura' },
      { id: 102, label: 'Espuma' },
      { id: 103, label: 'Escova' },
      { id: 104, label: 'Saco de Lixo' },
      { id: 105, label: 'Rodo' },
      { id: 106, label: 'Pano' },
    ],
    espacoGondola: { label: 'Vassouras: igual ou maior que 50%', pts: 40 },
    clipStrip: {
      labels: ['Não Possui', '01 Clip Strip', '02 ou mais'],
      pts: [0, 20, 40],
    },
  },
  {
    id: 'higiene',
    nome: '🪥 Higiene Adulto e Infantil',
    perguntas: [
      {
        id: 7,
        texto:
          'Todos os produtos Condor da categoria Higiene Bucal estão com preço visível e corretos?',
        pts: 20,
      },
      {
        id: 8,
        texto:
          'As ESCOVAS DENTAIS ADULTO estão expostas e organizadas conforme o planejograma vigente?',
        pts: 20,
      },
      {
        id: 9,
        texto:
          'Posicionamento estratégico: Escovas Dentais Adulto na altura dos olhos e/ou verticalizadas?',
        pts: 10,
      },
    ],
    pontoExtra: { id: 10, texto: 'Possui Ponto Extra?', pts: 60 },
    mixOpcoes: [
      { id: 111, label: 'Esc Dental Adulto' },
      { id: 112, label: 'Esc Dental Infantil' },
      { id: 113, label: 'Gel Dental' },
      { id: 114, label: 'Fio Dental' },
    ],
    espacoGondola: {
      label: 'Escovas Dentais Adulto: igual ou maior que 30%',
      pts: 50,
    },
    clipStrip: {
      labels: ['Não Possui', '01 Clip Strip', '02 ou mais'],
      pts: [0, 30, 60],
    },
  },
  {
    id: 'infantil',
    nome: '👶 Higiene Infantil',
    perguntas: [
      {
        id: 11,
        texto:
          'Todos os produtos Condor da categoria Higiene Infantil estão com preço visível e corretos?',
        pts: 20,
      },
      {
        id: 12,
        texto:
          'As ESCOVAS DENTAIS INFANTIL estão expostas e organizadas conforme o planejograma vigente?',
        pts: 20,
      },
      {
        id: 13,
        texto:
          'Posicionamento estratégico: HB Infantil na altura dos olhos e/ou verticalizada?',
        pts: 10,
      },
      {
        id: 15,
        texto:
          'Validade e conservação: produtos dentro do prazo, embalagens em bom estado?',
        pts: 20,
      },
    ],
    pontoExtra: { id: 14, texto: 'Possui Ponto Extra?', pts: 60 },
    mixOpcoes: [
      { id: 121, label: 'Esc Infantil 3-6' },
      { id: 122, label: 'Esc Infantil 6+' },
      { id: 123, label: 'Esc Infantil 10+' },
    ],
    espacoGondola: {
      label: 'Escova Infantil: igual ou maior que 50%',
      pts: 50,
    },
    clipStrip: {
      labels: ['Não Possui', '01 Clip Strip', '02 ou mais'],
      pts: [0, 30, 60],
    },
  },
  {
    id: 'beleza',
    nome: '💇 Beleza',
    perguntas: [
      {
        id: 16,
        texto:
          'Todos os produtos Condor da categoria Beleza estão com preço visível e corretos?',
        pts: 20,
      },
      {
        id: 17,
        texto:
          'As ESCOVAS DE CABELO E PENTES estão expostas conforme o planejograma vigente?',
        pts: 20,
      },
      {
        id: 19,
        texto:
          'Organização da gôndola: produtos agrupados, alinhados, bloqueados, sem lacunas nem sobreposição?',
        pts: 20,
      },
    ],
    pontoExtra: { id: 18, texto: 'Possui Ponto Extra?', pts: 60 },
    mixOpcoes: [
      { id: 131, label: 'Escova de Cabelo' },
      { id: 132, label: 'Banho' },
      { id: 133, label: 'Pente' },
    ],
    espacoGondola: {
      label: 'Esc Cabelo e Pentes: igual ou maior que 50%',
      pts: 40,
    },
    clipStrip: {
      labels: ['Não Possui', '01 Clip Strip', '02 ou mais'],
      pts: [0, 30, 60],
    },
  },
];
