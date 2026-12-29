// ════════════════════════════════════════════════════════════════════════
// FERRERO — Guia de Execução CNNE 2025/2026, Sessione 2 ("My Perfect Store")
//
// Fonte: DADOS_PROJETO_PEX/"Guia de Execução_CNNE_2026_SS2 (6).pdf", 133 págs.
// O sortimento de cada canal está SÓ nas imagens do PDF (o texto traz apenas
// os códigos de pack), então as páginas 44 a 116 foram renderizadas e
// transcritas uma a uma. O cadastro de SKU (nome, código, EAN) veio do texto
// das páginas 127 a 132.
//
// Decisões fechadas com o Fernando (04/09/2026):
//   - o guia é do CNNE (18 estados do Centro-Norte-Nordeste), mas vale para
//     todas as filiais, como foi feito na Mars Choco;
//   - categoria = ONDE o promotor executa (CHECKOUT, GÔNDOLA, NUTELLA),
//     porque é assim que ele caminha na loja;
//   - produto escopado por canal, como na Mars: o promotor escolhe o canal e
//     recebe só o mix daquela loja;
//   - medição de espaço no padrão da Colgate (campo numérico no checklist).
//
// Regras de rodapé do guia, aplicadas aqui:
//   *   Rocher não se aplica a ambiente sem refrigeração nem ao Norte.
//   **  T7/T8/T12 só em Natal, Páscoa, Dia das Mães e Dia dos Namorados
//       → nivel 'sazonal'.
//   *** Tic Tac T100 vai em clip strip; sem clip strip, na gôndola de balas.
// ════════════════════════════════════════════════════════════════════════
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const INDUSTRIA = {
  id: 'ferrero',
  nome: 'Ferrero',
  emoji: '🍫',
  corHeader: 'linear-gradient(135deg, #3d1f0f 0%, #8b4513 100%)',
};

/// Canais do "My Perfect Store", na ordem do índice do guia (pág. 41-42).
/// Lasa saiu a pedido do Fernando (04/09/2026): não é canal atendido.
const CANAIS = [
  ['10+ CK', '10+ CK — Super e Hiper'],
  ['5a9 CK', '5 a 9 CK — Super Pequeno'],
  ['1a4 CK', '1 a 4 CK — Super Independente'],
  ['Conveniencia', 'Conveniências Petroleiras'],
  ['Tradicional', 'Tradicional'],
  ['Bar', 'Bar'],
  ['Farma', 'Farma'],
  ['Clube', 'Clube de Compras'],
  ['Atacarejo', 'Atacarejo'],
  ['Atacado Doceiro', 'Atacado Doceiro'],
  ['Atacado Servico', 'Atacado de Serviço'],
];

// ── blocos de sortimento reaproveitados ────────────────────────────────
// O guia repete o mesmo mix em vários canais; nomear os blocos evita
// divergência entre canais que deveriam ser iguais.

/// Tic Tac aparece com um número variável de sabores conforme o canal.
/// A ordem é a do planograma e deve ser mantida na execução.
const TICTAC = {
  6: 'Tic Tac T30 — 6 sabores (Menta, Menta Fresh, Laranja, Frutas, Morango, Citrus Mix)',
  3: 'Tic Tac T30 — 3 sabores (Menta, Laranja, Frutas)',
  2: 'Tic Tac T30 — 2 sabores (Menta, Laranja)',
};
const TICTAC_TWO = 'Tic Tac Two (Framboesa e Limão, Menta Fresh)';

/// Checkout completo — 10+ CK, 5 a 9 CK, Conveniências.
const CKO_COMPLETO = [
  ['Ferrero Rocher T3', 'refrigeracao'],
  ['Raffaello T3'],
  ['Kinder Joy T1 Laranja'],
  ['Kinder Joy T1 Roxo'],
  ['Kinder Bueno White T2'],
  ['Nutella B-ready T1'],
  ['Kinder Tronky T1'],
  [TICTAC[6]],
  [TICTAC_TWO],
];

/// Gôndola completa — 10+ CK e 5 a 9 CK.
const GONDOLA_COMPLETA = [
  ['Ferrero Rocher T8', 'refrigeracao'],
  ['Raffaello T9'],
  ['Raffaello T15'],
  ['Kinder Joy T2 Laranja'],
  ['Kinder Joy T2 Roxo'],
  ['Ferrero Collection T7', 'sazonal'],
  ['Ferrero Rocher T8 (caixa)', 'sazonal'],
  ['Ferrero Rocher T12', 'sazonal'],
  ['Kinder Bueno White T1'],
  ['Nutella B-ready T1'],
  ['Kinder Tronky T1'],
  ['Tic Tac T100 — clip strip'],
];

// ── sortimento por canal ───────────────────────────────────────────────
// [canal] → { CATEGORIA: [[nome, flag?], ...] }
// flag: 'sazonal' = só em data comemorativa | 'refrigeracao' = exige refrigeração
const MIX = {
  '10+ CK': {
    CHECKOUT: CKO_COMPLETO,
    'GÔNDOLA': GONDOLA_COMPLETA,
    NUTELLA: [['Nutella 140g'], ['Nutella 350g'], ['Nutella 650g']],
  },

  '5a9 CK': {
    CHECKOUT: CKO_COMPLETO,
    'GÔNDOLA': GONDOLA_COMPLETA,
    NUTELLA: [['Nutella 140g'], ['Nutella 350g']],
  },

  '1a4 CK': {
    CHECKOUT: [
      ['Ferrero Rocher T3', 'refrigeracao'],
      ['Raffaello T3'],
      ['Kinder Joy T1 Laranja'],
      ['Kinder Joy T1 Roxo'],
      ['Kinder Bueno White T2'],
      ['Nutella B-ready T1'],
      ['Kinder Tronky T1'],
      [TICTAC[3]],
      [TICTAC_TWO],
    ],
    'GÔNDOLA': [
      ['Raffaello T9'],
      ['Kinder Bueno White T1'],
      ['Kinder Joy T2 Laranja'],
      ['Kinder Joy T2 Roxo'],
      ['Nutella B-ready T1'],
      ['Kinder Tronky T1'],
    ],
    NUTELLA: [['Nutella 140g']],
  },

  Conveniencia: {
    CHECKOUT: CKO_COMPLETO,
    'GÔNDOLA': [['Raffaello T9']],
    NUTELLA: [['Nutella 140g']],
  },

  Tradicional: {
    CHECKOUT: [
      ['Ferrero Rocher T3', 'refrigeracao'],
      ['Raffaello T3'],
      ['Kinder Joy T1 Laranja'],
      ['Kinder Joy T1 Roxo'],
      ['Kinder Bueno White T2'],
      ['Nutella B-ready T1'],
      ['Kinder Tronky T1'],
      [TICTAC[2]],
      [TICTAC_TWO],
    ],
    NUTELLA: [['Nutella 140g']],
  },

  // Bar não tem Rocher, Kinder Joy nem Tic Tac Two.
  Bar: {
    CHECKOUT: [
      ['Raffaello T3'],
      ['Kinder Bueno White T2'],
      ['Nutella B-ready T1'],
      ['Kinder Tronky T1'],
      [TICTAC[2]],
    ],
  },

  Farma: {
    CHECKOUT: [
      ['Ferrero Rocher T3', 'refrigeracao'],
      ['Raffaello T3'],
      ['Kinder Joy T1 Laranja'],
      ['Kinder Joy T1 Roxo'],
      ['Kinder Bueno White T2'],
      ['Nutella B-ready T1'],
      ['Kinder Tronky T1'],
      [TICTAC[3]],
      [TICTAC_TWO],
    ],
  },

  // Clube de Compras é venda em display: não há checkout, só gôndola.
  Clube: {
    'GÔNDOLA': [
      ['Raffaello T15'],
      ['Kinder Joy T2 Laranja'],
      ['Kinder Joy T2 Roxo'],
      ['Kinder Joy T1x8 Laranja — display'],
      ['Kinder Joy T1x8 Roxo — display'],
      ['Nutella B-ready T1x10 — display'],
      ['Kinder Tronky T1 — display'],
      ['Kinder Bueno White T2x15 — display'],
      ['Kinder Bueno White T2x3'],
      [TICTAC[6] + ' — display'],
      [TICTAC_TWO + ' — display'],
    ],
    NUTELLA: [['Nutella 650g']],
  },

  Atacarejo: {
    CHECKOUT: [
      ['Kinder Joy T2 Laranja'],
      ['Kinder Joy T2 Roxo'],
      ['Nutella B-ready T1 — unidade'],
      ['Kinder Tronky T1 — unidade'],
      ['Kinder Bueno White T2x15 — display'],
      [TICTAC[2] + ' — display'],
      [TICTAC_TWO + ' — display'],
    ],
    'GÔNDOLA': [
      ['Ferrero Collection T7', 'sazonal'],
      ['Ferrero Rocher T8 (caixa)', 'sazonal'],
      ['Ferrero Rocher T12', 'sazonal'],
      ['Raffaello T9'],
      ['Nutella B-ready T1x10 — display'],
      ['Kinder Joy T2 Laranja'],
      ['Kinder Joy T2 Roxo'],
      ['Kinder Joy T1x8 Laranja — display'],
      ['Kinder Joy T1x8 Roxo — display'],
      ['Kinder Tronky T1x10 — display'],
      ['Kinder Bueno White T2x30 — display'],
      [TICTAC[6] + ' — display'],
      [TICTAC_TWO + ' — display'],
    ],
    // Atacarejo usa embalagens próprias do canal (Fernando, 04/09/2026):
    // 375g no lugar da 350g e 700g no lugar da 650g.
    NUTELLA: [['Nutella 140g'], ['Nutella 375g'], ['Nutella 700g']],
  },

  'Atacado Doceiro': {
    CHECKOUT: [
      ['Kinder Joy T2 Laranja'],
      ['Kinder Joy T2 Roxo'],
      ['Nutella B-ready T1 — unidade/display'],
      ['Kinder Tronky T1 — unidade/display'],
      ['Kinder Bueno White T2x15 — display'],
      [TICTAC[2]],
      [TICTAC_TWO + ' — display'],
    ],
    'GÔNDOLA': [
      ['Raffaello T9'],
      ['Raffaello T15'],
      ['Kinder Joy T1x8 Laranja — display'],
      ['Kinder Joy T1x8 Roxo — display'],
      ['Nutella B-ready T1x10 — display'],
      ['Kinder Tronky T1x10 — display'],
      ['Kinder Bueno White T2x30 — display'],
      [TICTAC[6] + ' — display'],
      [TICTAC_TWO + ' — display'],
    ],
    NUTELLA: [['Nutella 140g'], ['Nutella 650g']],
  },

  // Atacado de Serviço tem um sortimento único, sem separar checkout de gôndola.
  'Atacado Servico': {
    'GÔNDOLA': [
      ['Kinder Joy T1x8 Laranja — display'],
      ['Kinder Joy T1x8 Roxo — display'],
      ['Kinder Bueno White T2x15 — display'],
      ['Kinder Tronky T1x10 — display'],
      ['Nutella B-ready T1x10 — display'],
      [TICTAC[3] + ' — display'],
      [TICTAC_TWO + ' — display'],
    ],
    NUTELLA: [['Nutella 140g'], ['Nutella 650g']],
  },
};

/// Ligar quando as imagens de espaço em gôndola estiverem em
/// <projeto>/public/ferrero no servidor. Enquanto estiver false, o checklist
/// sobe só com o sortimento — sem imagem quebrada na mão do promotor.
const INCLUIR_ESPACO = false;

/// Espaço em gôndola: cada canal tem sua página no guia, renderizada em
/// backend/public/ferrero. O texto abaixo é a meta escrita, que aparece acima
/// da imagem — só o 10+ CK traz o detalhamento marca a marca no guia.
const ESPACO = {
  '10+ CK': [
    'espaco-10-ck',
    'Ferrero ocupa 8,5% da categoria de chocolates: Premium Chocolates 3,5%, Kinder Kids 1,5%, ' +
      'Premium Snacks 3,5%. Dentro dos blocos: Rocher 75% e Raffaello 15%; Kinder Joy 30% ' +
      '(metade amarelo, metade roxo); Bueno 60%, B-ready 30%, Tronky 10%.',
  ],
  '5a9 CK': ['espaco-5a9-ck', 'Meça a metragem da categoria de chocolates e a da Ferrero.'],
  '1a4 CK': ['espaco-1a4-ck', 'Meça a metragem da categoria de chocolates e a da Ferrero.'],
  Conveniencia: ['espaco-conveniencia', 'Meça a metragem da categoria de chocolates e a da Ferrero.'],
  Clube: ['espaco-clube', 'Meça a metragem da categoria de chocolates e a da Ferrero.'],
  Atacarejo: ['espaco-atacarejo', 'Meça a metragem da categoria de chocolates e a da Ferrero.'],
  'Atacado Doceiro': ['espaco-atacado-doceiro', 'Meça a metragem da categoria de chocolates e a da Ferrero.'],
};

// ── fotos de produto ───────────────────────────────────────────────────
// Recortadas das páginas do guia (o PDF não traz o SKU em texto, só a foto
// com o código de pack embaixo). Um arquivo por embalagem, servido de
// <projeto>/public/ferrero.
const FOTO = {
  'Ferrero Rocher T3': 'rocher-t3',
  'Raffaello T3': 'raffaello-t3',
  'Kinder Joy T1 Laranja': 'kinder-joy-t1-laranja',
  'Kinder Joy T1 Roxo': 'kinder-joy-t1-roxo',
  'Kinder Bueno White T2': 'bueno-t2',
  'Nutella B-ready T1': 'b-ready-t1',
  'Kinder Tronky T1': 'tronky-t1',
  'Ferrero Rocher T8': 'rocher-t8',
  'Raffaello T9': 'raffaello-t9',
  'Raffaello T15': 'raffaello-t15',
  'Kinder Joy T2 Laranja': 'kinder-joy-t2-laranja',
  'Kinder Joy T2 Roxo': 'kinder-joy-t2-roxo',
  'Ferrero Collection T7': 'collection-t7',
  'Ferrero Rocher T8 (caixa)': 'rocher-t8-caixa',
  'Ferrero Rocher T12': 'rocher-t12',
  'Kinder Bueno White T1': 'bueno-t1',
  'Tic Tac T100 — clip strip': 'tictac-t100',
  'Nutella 140g': 'nutella-140g',
  'Nutella 350g': 'nutella-350g',
  'Nutella 650g': 'nutella-650g',
  'Nutella 375g': 'nutella-350g',   // o guia não fotografa a 375g
  'Nutella 700g': 'nutella-650g',   // idem para a 700g
  'Kinder Joy T1x8 Laranja — display': 'kinder-joy-t1x8-laranja-display',
  'Kinder Joy T1x8 Roxo — display': 'kinder-joy-t1x8-roxo-display',
  'Nutella B-ready T1x10 — display': 'b-ready-t1x10-display',
  'Kinder Tronky T1 — display': 'tronky-t1-display',
  'Kinder Tronky T1x10 — display': 'tronky-t1x10-display',
  'Kinder Bueno White T2x15 — display': 'bueno-t2x15-display',
  'Kinder Bueno White T2x30 — display': 'bueno-t2x30-display',
  'Kinder Bueno White T2x3': 'bueno-t2x3',
};

/// Tic Tac muda de foto conforme o número de sabores do canal.
function fotoDe(nome) {
  if (FOTO[nome]) return FOTO[nome];
  if (nome.startsWith('Tic Tac Two')) return nome.includes('display') ? 'tictac-two-display' : 'tictac-two';
  if (nome.startsWith('Tic Tac T30')) return nome.includes('display') ? 'tictac-t30-display' : 'tictac-t30-6';
  if (nome.startsWith('Nutella B-ready T1 —')) return 'b-ready-t1';
  if (nome.startsWith('Kinder Tronky T1 —')) return 'tronky-t1';
  return null;
}

// ── referência visual de cada bloco ────────────────────────────────────
// Páginas do guia renderizadas: planograma do checkout, espaço em gôndola
// (que traz as metas de %) e planograma da Nutella.
const REF = {
  '10+ CK': { CHECKOUT: 'cko', 'GÔNDOLA': 'gondola', NUTELLA: 'nutella' },
  '5a9 CK': { CHECKOUT: 'cko', 'GÔNDOLA': 'gondola', NUTELLA: 'nutella' },
  '1a4 CK': { CHECKOUT: 'cko', 'GÔNDOLA': 'gondola', NUTELLA: 'nutella' },
  Conveniencia: { CHECKOUT: 'cko', 'GÔNDOLA': 'gondola', NUTELLA: 'nutella' },
  Tradicional: { CHECKOUT: 'cko', NUTELLA: 'nutella' },
  Bar: { CHECKOUT: 'cko' },
  Farma: { CHECKOUT: 'cko' },
  Clube: { 'GÔNDOLA': 'gondola', NUTELLA: 'nutella' },
  Atacarejo: { CHECKOUT: 'cko', 'GÔNDOLA': 'gondola', NUTELLA: 'nutella' },
  'Atacado Doceiro': { CHECKOUT: 'cko', 'GÔNDOLA': 'gondola', NUTELLA: 'nutella' },
  'Atacado Servico': { 'GÔNDOLA': 'gondola' },
};
const ARQ_CANAL = {
  '10+ CK': '10mais-ck', '5a9 CK': '5a9-ck', '1a4 CK': '1a4-ck',
  Conveniencia: 'conveniencia', Tradicional: 'tradicional', Bar: 'bar',
  Farma: 'farma', Clube: 'clube', Atacarejo: 'atacarejo',
  'Atacado Doceiro': 'atacado-doceiro', 'Atacado Servico': 'atacado-servico',
};

// ── % de participação em gôndola ───────────────────────────────────────
// O promotor mede com a trena e responde se a meta do canal foi atingida.
// Os números vêm da página "Espaço em Gôndola" de cada canal — e mudam de
// canal para canal: o 10+ CK pede Rocher 75% / Raffaello 15% do bloco
// Premium, o 5 a 9 pede 60% / 40%, e Atacarejo, Clube e Doceiro sobem a
// participação total da Ferrero de 8,5% para 8,75%.
const PARTICIPACAO = {
  '10+ CK': ['8,5%', '3,5%', '1,5%', '3,5%',
    'Rocher 75% e Raffaello 15% do bloco Premium Chocolates',
    'Kinder Joy 30% do bloco Kinder Kids (metade amarelo, metade roxo)',
    'Bueno 60%, B-ready 30% e Tronky 10% do bloco Premium Snacks',
    '28% do espaço de pastas doces (Nutella 140g 30%, 350g 50%, 650g 20%)'],
  '5a9 CK': ['8,5%', '3,5%', '1,5%', '3,5%',
    'Rocher 60% e Raffaello 40% do bloco Premium Chocolates',
    'Kinder Joy 30% do bloco Kinder Kids (metade amarelo, metade roxo)',
    'Bueno 60%, B-ready 30% e Tronky 10% do bloco Premium Snacks',
    '28% do espaço de pastas doces (Nutella 140g 60%, 350g 40%)'],
  '1a4 CK': ['6%', '1%', '1,5%', '3,5%',
    'Raffaello 100% do bloco Premium Chocolates',
    'Kinder Joy 100% do bloco Kinder Kids (metade amarelo, metade roxo)',
    'Bueno 60%, B-ready 30% e Tronky 10% do bloco Premium Snacks',
    '28% do espaço de pastas doces (Nutella 140g 100%)'],
  Conveniencia: ['1%', '100%', null, null,
    'Raffaello ocupa 100% do espaço Ferrero',
    null, null,
    '28% do espaço de pastas doces (Nutella 140g 100%)'],
  Tradicional: [null, null, null, null, null, null, null,
    '28% do espaço de pastas doces (Nutella 140g 100%)'],
  Clube: ['8,75%', '3,5%', '1,75%', '3,5%',
    'Raffaello 100% do bloco Premium Chocolates',
    'Kinder Joy 100% do bloco Kinder Kids (metade amarelo, metade roxo)',
    'Bueno 60%, B-ready 30% e Tronky 10% do bloco Premium Snacks',
    '28% do espaço de pastas doces (Nutella 650g 100%)'],
  Atacarejo: ['8,75%', '3,5%', '1,75%', '3,5%',
    'Raffaello 100% do bloco Premium Chocolates',
    'Kinder Joy 100% do bloco Kinder Kids (metade amarelo, metade roxo)',
    'Bueno 60%, B-ready 30% e Tronky 10% do bloco Premium Snacks',
    '28% do espaço de pastas doces'],
  'Atacado Doceiro': ['8,75%', '3,5%', '1,75%', '3,5%',
    'Raffaello 100% do bloco Premium Chocolates',
    'Kinder Joy 100% do bloco Kinder Kids (metade amarelo, metade roxo)',
    'Bueno 60%, B-ready 30% e Tronky 10% do bloco Premium Snacks',
    '28% do espaço de pastas doces (Nutella 140g 30%, 650g 70%)'],
};

/// Vira uma lista de perguntas Sim/Não para o canal.
function perguntasParticipacao(canal) {
  const p = PARTICIPACAO[canal];
  if (!p) return [];
  const [total, premium, kids, snacks, ...detalhes] = p;
  const q = [];
  if (total) q.push([`Ferrero ocupa ${total} do espaço da categoria de chocolates?`]);
  if (premium) q.push([`Premium Chocolates ocupa ${premium} da categoria?`]);
  if (kids) q.push([`Kinder Kids ocupa ${kids} da categoria?`]);
  if (snacks) q.push([`Premium Snacks ocupa ${snacks} da categoria?`]);
  for (const d of detalhes) {
    if (!d) continue;
    q.push([d.startsWith('28%') ? `Ferrero ocupa ${d}?` : `Está respeitado: ${d}?`]);
  }
  return q;
}

// ── montagem ───────────────────────────────────────────────────────────
const ORDEM_CATEGORIA = ['CHECKOUT', 'GÔNDOLA', 'NUTELLA', 'PARTICIPAÇÃO'];

function montarProdutos() {
  // O mesmo SKU é conferido em mais de um ponto do mesmo canal (Nutella
  // B-ready e Kinder Tronky ficam no checkout E na gôndola, por exemplo).
  // São conferências diferentes, mas o banco exige nome único por canal —
  // então quem se repete leva o ponto de execução no nome.
  const repetido = {};
  for (const [codigo] of CANAIS) {
    const conta = {};
    for (const categoria of ORDEM_CATEGORIA) {
      const bloco = categoria === 'PARTICIPAÇÃO'
        ? perguntasParticipacao(codigo)
        : (MIX[codigo]?.[categoria] ?? []);
      for (const [nome] of bloco) {
        conta[nome] = (conta[nome] ?? 0) + 1;
      }
    }
    repetido[codigo] = new Set(Object.keys(conta).filter((n) => conta[n] > 1));
  }

  const linhas = [];
  let ordem = 0;
  for (const [codigo] of CANAIS) {
    const blocos = { ...MIX[codigo], 'PARTICIPAÇÃO': perguntasParticipacao(codigo) };
    if (!MIX[codigo]) throw new Error('canal sem mix: ' + codigo);
    for (const categoria of ORDEM_CATEGORIA) {
      for (const [nome, flag] of blocos[categoria] ?? []) {
        let final = nome;
        if (flag === 'refrigeracao') final += ' (não executar sem refrigeração)';
        if (repetido[codigo].has(nome)) {
          final += categoria === 'CHECKOUT' ? ' · no checkout' : ' · na gôndola';
        }
        const foto = categoria === 'PARTICIPAÇÃO' ? null : fotoDe(nome);
        linhas.push({
          industriaId: INDUSTRIA.id,
          nome: final,
          categoria,
          imagemUrl: foto ? `/ferrero/${foto}.jpg` : null,
          canalCodigo: codigo,
          nivel: flag === 'sazonal' ? 'sazonal' : 'obrigatorio',
          obrigatorio: flag !== 'sazonal',
          ordem: ordem++,
        });
      }
    }
  }

  // não pode sobrar nome repetido dentro de um canal
  const vistos = new Set();
  for (const l of linhas) {
    const chave = l.canalCodigo + '::' + l.nome;
    if (vistos.has(chave)) throw new Error('nome repetido no canal: ' + chave);
    vistos.add(chave);
  }
  return linhas;
}

async function main() {
  const produtos = montarProdutos();

  await prisma.industria.upsert({
    where: { id: INDUSTRIA.id },
    update: { nome: INDUSTRIA.nome, emoji: INDUSTRIA.emoji, corHeader: INDUSTRIA.corHeader, ativo: true },
    create: { ...INDUSTRIA, ativo: true },
  });

  // recria o catálogo do zero: o guia muda a cada sessione
  await prisma.produto.deleteMany({ where: { industriaId: INDUSTRIA.id } });
  await prisma.canalIndustria.deleteMany({ where: { industriaId: INDUSTRIA.id } });
  await prisma.referenciaVisual.deleteMany({ where: { industriaId: INDUSTRIA.id } });

  await prisma.canalIndustria.createMany({
    data: CANAIS.map(([codigo, nome], i) => ({
      industriaId: INDUSTRIA.id,
      codigo,
      nome,
      ordem: i + 1,
    })),
  });

  await prisma.produto.createMany({ data: produtos });

  const refs = [];
  for (const [canal, blocos] of Object.entries(REF)) {
    for (const [categoria, sufixo] of Object.entries(blocos)) {
      refs.push({
        industriaId: INDUSTRIA.id,
        categoria,
        canalCodigo: canal,
        nivel: null,
        imagemUrl: `/ferrero/ref-${ARQ_CANAL[canal]}-${sufixo}.jpg`,
        texto:
          categoria === 'CHECKOUT'
            ? 'Planograma do checkout — mantenha a ordem de sabores do Tic Tac.'
            : categoria === 'NUTELLA'
              ? 'Sortimento e espaço em gôndola da Nutella.'
              : 'Espaço em gôndola: meça com a trena e confira as metas abaixo.',
        ordem: 0,
      });
    }
  }
  await prisma.referenciaVisual.createMany({ data: refs });

  const porCanal = {};
  produtos.forEach((p) => {
    porCanal[p.canalCodigo] = (porCanal[p.canalCodigo] ?? 0) + 1;
  });
  console.log(`Ferrero: ${CANAIS.length} canais, ${produtos.length} itens`);
  CANAIS.forEach(([c, nome]) => console.log(`   ${nome.padEnd(30)} ${porCanal[c] ?? 0} itens`));
  const saz = produtos.filter((p) => p.nivel === 'sazonal').length;
  console.log(`   sazonais: ${saz}`);
}

if (require.main === module) {
  main()
    .catch((e) => {
      console.error('ERRO:', e.message);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

module.exports = { INDUSTRIA, CANAIS, MIX, ESPACO, INCLUIR_ESPACO, montarProdutos, ORDEM_CATEGORIA };
