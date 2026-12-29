const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const CANAIS = [
  { codigo: 'Trade', nome: 'Trade', ordem: 1 },
  { codigo: '1 a 4', nome: '1 a 4', ordem: 2 },
  { codigo: '5 a 9', nome: '5 a 9', ordem: 3 },
  { codigo: '10+', nome: '10+', ordem: 4 },
];

// nome, categoria, imagemUrl (local, /sufresh/... ou /panasonic/...)
const SUFRESH_PRODUTOS = [
  ['Sufresh Laranja 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-laranja-1l.jpg'],
  ['Sufresh Maçã 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-maca-1l.jpg'],
  ['Sufresh Maracujá 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-maracuja-1l.jpg'],
  ['Sufresh Morango 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-morango-1l.jpg'],
  ['Sufresh Pêssego 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-pessego-1l.jpg'],
  ['Sufresh Uva 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-uva-1l.jpg'],
  ['Sufresh Abacaxi 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-abacaxi-1l.jpg'],
  ['Sufresh Goiaba 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-goiaba-1l.jpg'],
  ['Sufresh Manga 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-manga-1l.jpg'],
  ['Sufresh Caju 1L', 'Sufresh Suco 1L', '/sufresh/sufresh-caju-1l.jpg'],

  ['Sufresh Laranja 200ml', 'Sufresh Suco 200ml', '/sufresh/sufresh-laranja-tp200.jpg'],
  ['Sufresh Maçã 200ml', 'Sufresh Suco 200ml', '/sufresh/sufresh-maca-tp200.jpg'],
  ['Sufresh Maracujá 200ml', 'Sufresh Suco 200ml', '/sufresh/sufresh-maracuja-tp200.jpg'],
  ['Sufresh Morango 200ml', 'Sufresh Suco 200ml', '/sufresh/sufresh-morango-tp200.jpg'],
  ['Sufresh Pêssego 200ml', 'Sufresh Suco 200ml', '/sufresh/sufresh-pessego-tp200.jpg'],
  ['Sufresh Uva 200ml', 'Sufresh Suco 200ml', '/sufresh/sufresh-uva-tp200.jpg'],
  ['Sufresh Manga 200ml', 'Sufresh Suco 200ml', '/sufresh/sufresh-manga-tp200.jpg'],

  ['Sufresh Laranja Lata 330ml', 'Sufresh Suco Lata 330ml', '/sufresh/sufresh-laranja-lata330.jpg'],
  ['Sufresh Maçã Lata 330ml', 'Sufresh Suco Lata 330ml', '/sufresh/sufresh-maca-lata330.jpg'],
  ['Sufresh Maracujá Lata 330ml', 'Sufresh Suco Lata 330ml', '/sufresh/sufresh-maracuja-lata330.jpg'],
  ['Sufresh Morango Lata 330ml', 'Sufresh Suco Lata 330ml', '/sufresh/sufresh-morango-lata330.jpg'],
  ['Sufresh Pêssego Lata 330ml', 'Sufresh Suco Lata 330ml', '/sufresh/sufresh-pessego-lata330.jpg'],
  ['Sufresh Uva Lata 330ml', 'Sufresh Suco Lata 330ml', '/sufresh/sufresh-uva-lata330.jpg'],

  ['Feel Good Chá Branco c/ Lichia 1L', 'Feel Good Chá 1L', '/sufresh/feelgood-chabranco-lichia-1l.jpg'],
  ['Feel Good Chá Branco c/ Pitaya 1L', 'Feel Good Chá 1L', '/sufresh/feelgood-chabranco-pitaya-1l.jpg'],
  ['Feel Good Chá Vermelho c/ Amora 1L', 'Feel Good Chá 1L', '/sufresh/feelgood-chavermelho-amora-1l.jpg'],
  ['Feel Good Chá Verde c/ Laranja e Gengibre 1L', 'Feel Good Chá 1L', '/sufresh/feelgood-chaverde-laranjagengibre-1l.jpg'],
  ['Feel Good Chá Verde c/ Limão 1L', 'Feel Good Chá 1L', '/sufresh/feelgood-chaverde-limao-1l.jpg'],

  ['Feel Good Chá Branco c/ Lichia 200ml', 'Feel Good Chá 200ml', '/sufresh/feelgood-chabranco-lichia-200ml.jpg'],
  ['Feel Good Chá Verde c/ Limão 200ml', 'Feel Good Chá 200ml', '/sufresh/feelgood-chaverde-limao-200ml.jpg'],

  ['Feel Good Chá Branco c/ Pitaya Lata 330ml', 'Feel Good Chá Lata 330ml', '/sufresh/feelgood-chabranco-pitaya-lata330.jpg'],
  ['Feel Good Chá Branco c/ Lichia Lata 330ml', 'Feel Good Chá Lata 330ml', '/sufresh/feelgood-chabranco-lichia-lata330.jpg'],
  ['Feel Good Chá Verde c/ Laranja e Gengibre Lata 330ml', 'Feel Good Chá Lata 330ml', '/sufresh/feelgood-chaverde-laranjagengibre-lata330.jpg'],
  ['Feel Good Chá Verde c/ Limão Lata 330ml', 'Feel Good Chá Lata 330ml', '/sufresh/feelgood-chaverde-limao-lata330.jpg'],
  ['Feel Good Chá Vermelho c/ Amora Lata 330ml', 'Feel Good Chá Lata 330ml', '/sufresh/feelgood-chavermelho-amora-lata330.jpg'],
];

const PANASONIC_PRODUTOS = [
  ['Bateria Lítio Botão CR2016', 'Bateria Lítio Botão', '/panasonic/panasonic-cr2016.jpg'],
  ['Bateria Lítio Botão CR2025', 'Bateria Lítio Botão', '/panasonic/panasonic-cr2025.jpg'],
  ['Bateria Lítio Botão CR2032', 'Bateria Lítio Botão', '/panasonic/panasonic-cr2032.jpg'],
  ['Bateria Lítio Botão CR2032 (1B)', 'Bateria Lítio Botão', '/panasonic/panasonic-cr2032-1b.jpg'],

  ['Bateria Alcalina Power 12V (LRV08)', 'Bateria Alcalina 12V', '/panasonic/panasonic-lrv08-1b.jpg'],
  ['Bateria Alcalina Power 12V Cartelão (LRV08 1B)', 'Bateria Alcalina 12V', '/panasonic/panasonic-lrv08-1bt.jpg'],

  ['Pilha Alcalina Power AA (LR6XAB 2B)', 'Pilha AA/AAA Power Alcalina', '/panasonic/panasonic-lr6xab-2b.jpg'],
  ['Pilha Alcalina Power AA Cartelão (LR6XAB 2B)', 'Pilha AA/AAA Power Alcalina', '/panasonic/panasonic-lr6xab-2bt.jpg'],
  ['Pilha Alcalina Power AA (LR6XAB 8B)', 'Pilha AA/AAA Power Alcalina', '/panasonic/panasonic-lr6xab-8b.jpg'],
  ['Pilha Alcalina Power AAA (LR03XAB 2B)', 'Pilha AA/AAA Power Alcalina', '/panasonic/panasonic-lr03xab-2b.jpg'],
  ['Pilha Alcalina Power AAA (LR03XAB 4B)', 'Pilha AA/AAA Power Alcalina', '/panasonic/panasonic-lr03xab-4b.jpg'],
  ['Pilha Alcalina Power AAA (LR03XAB 6B)', 'Pilha AA/AAA Power Alcalina', '/panasonic/panasonic-lr03xab-6b.jpg'],
  ['Pilha Alcalina Power AAA (LR03XAB 8B)', 'Pilha AA/AAA Power Alcalina', '/panasonic/panasonic-lr03xab-8b.jpg'],

  ['Bateria Alcalina Power 9V (6LF22XAB)', 'Bateria 9V / Pilha C / D Alcalina', '/panasonic/panasonic-6lf22xab-9v.jpg'],
  ['Pilha Alcalina Power C (LR14XAB 2B)', 'Bateria 9V / Pilha C / D Alcalina', '/panasonic/panasonic-lr14xab-c-2b.jpg'],
  ['Pilha Alcalina Power D (LR20XAB 2B)', 'Bateria 9V / Pilha C / D Alcalina', '/panasonic/panasonic-lr20xab-d-2b.jpg'],

  ['Pilha Comum AA (UM3SHS)', 'Pilha Comum', '/panasonic/panasonic-um3shs.jpg'],
  ['Pilha Comum AA L8P6 (UM3SHSL8L6)', 'Pilha Comum', '/panasonic/panasonic-um3shs-l8p6.jpg'],
  ['Pilha Comum AAA (R03UAL 4B)', 'Pilha Comum', '/panasonic/panasonic-r03ual-4b.jpg'],
  ['Pilha Comum AAA L8P6 (R03UAL)', 'Pilha Comum', '/panasonic/panasonic-r03ual-l8p6.jpg'],
  ['Pilha Comum AA Tubo (UM3SHS)', 'Pilha Comum', '/panasonic/panasonic-um3sh-tubo.jpg'],
  ['Pilha Comum AAA Tubo (R03UAL)', 'Pilha Comum', '/panasonic/panasonic-r03ual-tubo.jpg'],

  ['Pilha Comum D (UM1SHS128)', 'Pilha Comum D / Premium', '/panasonic/panasonic-um1shs128-d.jpg'],
  ['Pilha Comum D Bandeja (UM1SH)', 'Pilha Comum D / Premium', '/panasonic/panasonic-um1sh-bandeja-d.jpg'],
  ['Pilha Alcalina Premium AA (LR6EGR 2B)', 'Pilha Comum D / Premium', '/panasonic/panasonic-lr6egr-2b.jpg'],
  ['Pilha Alcalina Premium AA (LR6EGR 4B)', 'Pilha Comum D / Premium', '/panasonic/panasonic-lr6egr-4b.jpg'],
  ['Pilha Alcalina Premium AA (LR6EGR 6B)', 'Pilha Comum D / Premium', '/panasonic/panasonic-lr6egr-6b.jpg'],
  ['Pilha Alcalina Premium AAA (LR03EGR 2B)', 'Pilha Comum D / Premium', '/panasonic/panasonic-lr03egr-2b.jpg'],
  ['Pilha Alcalina Premium AAA (LR03EGR 4B)', 'Pilha Comum D / Premium', '/panasonic/panasonic-lr03egr-4b.jpg'],
  ['Pilha Alcalina Premium AAA (LR03EGR 6B)', 'Pilha Comum D / Premium', '/panasonic/panasonic-lr03egr-6b.jpg'],

  ['Pilha Recarregável Eneloop Branca AA (BK3MCCE)', 'Pilha Recarregável Eneloop', '/panasonic/panasonic-eneloop-bk3mcce-aa.jpg'],
  ['Pilha Recarregável Eneloop Branca AAA (BK4MCCE)', 'Pilha Recarregável Eneloop', '/panasonic/panasonic-eneloop-bk4mcce-aaa.jpg'],
  ['Pilha Recarregável Eneloop Pro AA (BK3HCCE)', 'Pilha Recarregável Eneloop', '/panasonic/panasonic-eneloop-bk3hcce-aa.jpg'],
  ['Pilha Recarregável Eneloop Pro AAA (BK4HCCE)', 'Pilha Recarregável Eneloop', '/panasonic/panasonic-eneloop-bk4hcce-aaa.jpg'],
];

async function seed(industriaId, nome, emoji, corHeader, produtos) {
  await prisma.industria.upsert({
    where: { id: industriaId },
    update: {},
    create: { id: industriaId, nome, emoji, corHeader, ativo: true },
  });

  for (const c of CANAIS) {
    await prisma.canalIndustria.upsert({
      where: { industriaId_codigo: { industriaId, codigo: c.codigo } },
      update: {},
      create: { industriaId, codigo: c.codigo, nome: c.nome, ordem: c.ordem },
    });
  }

  let ordem = 1;
  for (const [nomeProduto, categoria, imagemUrl] of produtos) {
    const existente = await prisma.produto.findFirst({
      where: { industriaId, canalCodigo: null, nome: nomeProduto },
    });
    if (!existente) {
      await prisma.produto.create({
        data: {
          industriaId,
          nome: nomeProduto,
          categoria,
          imagemUrl,
          canalCodigo: null,
          nivel: 'obrigatorio',
          obrigatorio: true,
          ordem: ordem,
          ativo: true,
        },
      });
    }
    ordem++;
  }
  console.log(`${nome}: ${produtos.length} produtos OK`);
}

(async () => {
  await seed('sufresh', 'Sufresh', '🧃', 'linear-gradient(135deg, #16a34a 0%, #22c55e 100%)', SUFRESH_PRODUTOS);
  await seed('panasonic', 'Panasonic', '🔋', 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)', PANASONIC_PRODUTOS);
  await prisma.$disconnect();
})().catch(async (e) => {
  console.error('ERRO:', e.message);
  await prisma.$disconnect();
  process.exit(1);
});
