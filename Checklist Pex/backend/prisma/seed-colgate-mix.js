// ════════════════════════════════════════════════════════════════════════
// COLGATE-PALMOLIVE — Manual de Visita Indireto, Regional Sul, Q3'2026
//
// Transcrito das 4 páginas do PDF (renderizadas com pdf.js para ler o layout,
// já que o texto do arquivo usa fonte subset e não decodifica dígitos).
//
// Estrutura decidida com o time:
//   - canal único "H&S"
//   - 9 categorias por tipo de produto (fio dental não existe no material)
//   - escovas separadas nas faixas PREMIUM / MEDIUM / VALUE do próprio manual
//   - item com ⭐ no manual = INOVAÇÃO (nivel 'inovacao')
//   - os preços de referência PR/SC/RS do manual NÃO são gravados: quem informa
//     o preço é o time de campo, na visita
// ════════════════════════════════════════════════════════════════════════
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Fotos de produto e planogramas, reduzidos para web e servidos de
// /public/colgate — mesmo lugar onde Condor e KraftHeinz guardam os deles.
const IMAGENS = require('./imagens-colgate.json');

/// Desligado a pedido do time (05/08/2026): o planograma e a pergunta de
/// execução saem do checklist por ora. O mapeamento abaixo fica pronto — basta
/// voltar para `true` e rodar o seed de novo para reativar.
const INCLUIR_PLANOGRAMAS = true;

/// Planograma que aparece ao FIM de cada categoria, com a pergunta de execução
/// (mesmo formato da Mondelez: imagem + "Planograma está correto?").
/// O checklist genérico mostra uma referência por categoria.
// 07/12/2026: volta só para creme dental, enxaguante e shampoo — displays não entram.
const PLANOGRAMA_POR_CATEGORIA = {
  'CREME DENTAL': 'oc-chb',
  'ENXAGUANTE BUCAL': 'oc',
  'SABONETE LÍQUIDO': 'pc', // barra + líquido no mesmo planograma, no fim do bloco
  SHAMPOO: 'hair',
};

const INDUSTRIA = {
  id: 'colgate',
  nome: 'Colgate',
  emoji: '🦷',
  corHeader: 'linear-gradient(135deg, #c8102e 0%, #e4002b 100%)',
  canais: [{ codigo: 'H&S', nome: 'H&S', ordem: 1 }],
};

// [nome, categoria, inovacao?]
// A ordem da lista é a ordem em que os blocos aparecem no manual.
const CATALOGO = [
  // ── CREME DENTAL ─────────────────────────────────────────────────────
  // Quarteto (pág. 1)
  ['Colgate Máxima Proteção Anticáries 120g', 'CREME DENTAL'],
  ['Colgate Tripla Ação Xtra White 120g', 'CREME DENTAL'],
  ['Sorriso Ah! Dentes Brancos 120g', 'CREME DENTAL'],
  ['Sorriso Ah! Tripla 120g', 'CREME DENTAL'],
  // Plano Sul (pág. 1)
  ['Sorriso Ah! Fresh 90g', 'CREME DENTAL'],
  ['Sorriso Xtreme Fresh 120g', 'CREME DENTAL'],
  ['Sorriso Ah! Fresh 3x90g', 'CREME DENTAL'],
  ['Colgate Luminous White Color Correct 70g', 'CREME DENTAL'],
  ['Colgate Tripla Ação Xtra White 70g', 'CREME DENTAL'],
  ['Colgate Tripla Ação Xtra White 3x70g', 'CREME DENTAL'],
  // Packs Oral Care (pág. 1)
  ['Colgate Sensitive Pro-Alívio 90g 3x', 'CREME DENTAL'],
  ['Colgate Total Original Mint 90g 3x — Cód. 985', 'CREME DENTAL'],
  ['Colgate Tripla Ação Preço Especial 180g', 'CREME DENTAL'],
  ['Colgate Natural Extracts 90g 3x', 'CREME DENTAL'],
  ['Colgate Total Whitening 90g 3x — Cód. 970', 'CREME DENTAL'],
  // TP Total (pág. 1)
  ['Colgate Total Original Mint 90g — Cód. 971', 'CREME DENTAL'],
  ['Colgate Total Whitening 90g', 'CREME DENTAL'],
  ['Colgate Total Fresh Mint 90g', 'CREME DENTAL'],
  ['Colgate Total Original Mint 180g — Cód. 976', 'CREME DENTAL'],
  ['Colgate Total Whitening 180g', 'CREME DENTAL'],
  // Lançamentos Q2'26 (pág. 3)
  ['Colgate Luminous White Brilliant 140g', 'CREME DENTAL', true],
  // nome literal da embalagem (img-060); o manual usa três grafias diferentes
  // para o mesmo SKU ("Limpeza Interdental", "Total Interdental", "Total
  // Limpeza Profunda") — padronizado aqui
  ['Colgate Total Limpeza Profunda Interdental 90g — Cód. 12024', 'CREME DENTAL', true],
  ['Colgate Total Limpeza Profunda Interdental 180g — Cód. 12040', 'CREME DENTAL', true],
  ['Colgate Creme Dental Kids Harry Potter 100g', 'CREME DENTAL', true],
  ['Colgate Luminous White Color Correct 133g', 'CREME DENTAL', true],
  // Lançamentos Q3'26 (pág. 3)
  ['Colgate Luminous White Color Correct 99,7g', 'CREME DENTAL', true],
  // O manual junta os dois cartuchos sob a legenda "GRENAL", mas são dois SKUs
  // distintos — nomes confirmados pelo time.
  ['Creme Dental Sorriso Fresh Gel Edição Limitada Grêmio 90g', 'CREME DENTAL', true],
  ['Creme Dental Sorriso Fresh Internacional Edição Limitada 90g', 'CREME DENTAL', true],
  ['Colgate Total Fresh & Whitening 140g', 'CREME DENTAL', true],
  ['Colgate Total Fresh & Whitening 180g', 'CREME DENTAL', true],
  ['Colgate Total Fresh & Whitening 220g', 'CREME DENTAL', true],
  ['Colgate Total Bipack 180g Tartar & Whitening', 'CREME DENTAL', true],
  // Inovações incluídas em 07/12/2026
  ['Colgate Tripla Ação Xtra White 180g — Cód. 12760', 'CREME DENTAL', true],
  ['Sorriso Fresh Melancia 90g — Cód. 12719', 'CREME DENTAL', true],

  // ── ENXAGUANTE BUCAL ─────────────────────────────────────────────────
  // Cada bloco (250ml e 500ml) tem UMA estrela, sobre o frasco de Melancia —
  // não uma por sabor. O 750ml de melancia é o lançamento de julho, por isso
  // também entra como inovação (o "Plax Watermelon 750ml" do manual é o mesmo
  // SKU, não um item à parte).
  ['Colgate Plax Fresh Mint 250ml', 'ENXAGUANTE BUCAL'],
  ['Colgate Plax Melancia 250ml', 'ENXAGUANTE BUCAL', true],
  ['Colgate Plax Odor Control 250ml', 'ENXAGUANTE BUCAL'],
  ['Colgate Plax Fresh Mint 500ml', 'ENXAGUANTE BUCAL'],
  ['Colgate Plax Melancia 500ml', 'ENXAGUANTE BUCAL', true],
  ['Colgate Plax Odor Control 500ml', 'ENXAGUANTE BUCAL'],
  ['Colgate Plax Fresh Mint 750ml', 'ENXAGUANTE BUCAL'],
  ['Colgate Plax Odor Control 750ml', 'ENXAGUANTE BUCAL'],
  // O manual chama de "Plax Watermelon 750ml" no bloco de lançamentos e de
  // "Plax Melancia 750ml" no mix regular — é o mesmo frasco. Fica uma linha só,
  // com o nome em português, marcada como inovação.
  ['Colgate Plax Melancia 750ml', 'ENXAGUANTE BUCAL', true],
  ['Colgate Plax Ice Infinity 750ml', 'ENXAGUANTE BUCAL', true],
  ['Colgate Plax Xtra Chill 500ml — Cód. 12720', 'ENXAGUANTE BUCAL', true],

  // ── ESCOVA DENTAL · PREMIUM ──────────────────────────────────────────
  ['Escova Colgate Harry Potter 2pk', 'ESCOVA DENTAL · PREMIUM'],
  ['Escova Colgate Luminous White 2pk', 'ESCOVA DENTAL · PREMIUM', true],
  ['Escova Colgate Slim Soft Gold e Black 2pk', 'ESCOVA DENTAL · PREMIUM', true],
  ['Escova Colgate Total Limpeza Espuma e Whitening 2pk', 'ESCOVA DENTAL · PREMIUM'],
  ['Escova Colgate Slim Soft Black 4pk', 'ESCOVA DENTAL · PREMIUM'],
  ['Escova Colgate Sensitive 2pk', 'ESCOVA DENTAL · PREMIUM'],

  // ── ESCOVA DENTAL · MEDIUM ───────────────────────────────────────────
  ['Escova Colgate Pro Cuidado 2pk', 'ESCOVA DENTAL · MEDIUM', true],
  ['Escova Colgate ZigZag Carvão 2pk', 'ESCOVA DENTAL · MEDIUM'],
  ['Escova Colgate ZigZag Carvão 4pk', 'ESCOVA DENTAL · MEDIUM'],
  ['Escova Sorriso Carvão 2pk', 'ESCOVA DENTAL · MEDIUM'],
  ['Escova Sorriso Fresh 5pk', 'ESCOVA DENTAL · MEDIUM'],

  // ── ESCOVA DENTAL · VALUE ────────────────────────────────────────────
  ['Escova Colgate Extra Clean 3pk', 'ESCOVA DENTAL · VALUE'],
  ['Escova Colgate Classic Clean 3pk — Cód. 1758', 'ESCOVA DENTAL · VALUE'],
  ['Escova Colgate Classic Clean 1x', 'ESCOVA DENTAL · VALUE'],
  ['Escova Sorriso Original 1x', 'ESCOVA DENTAL · VALUE'],

  // ── ESCOVA DENTAL · LANÇAMENTOS ──────────────────────────────────────
  ['Escova Kids Harry Potter 1x', 'ESCOVA DENTAL · LANÇAMENTOS', true],
  ['Escova Kids Harry Potter 2pk', 'ESCOVA DENTAL · LANÇAMENTOS', true],
  ['Escova Kids Harry Potter 4pack', 'ESCOVA DENTAL · LANÇAMENTOS', true],

  // ── SABONETE BARRA ───────────────────────────────────────────────────
  ['Palmolive Sabonete Barra 85g', 'SABONETE BARRA'],
  ['Palmolive Sabonete Barra 150g', 'SABONETE BARRA'],
  ['Palmolive Sabonete Barra 3x85g', 'SABONETE BARRA'],
  ['Palmolive Sabonete Barra 6x85g', 'SABONETE BARRA'],
  ['Protex Limpeza Profunda Barra 85g', 'SABONETE BARRA'],
  ['Protex Limpeza Profunda Barra 3x85g', 'SABONETE BARRA'],
  ['Protex Limpeza Profunda Barra 6x85g', 'SABONETE BARRA'],

  // ── SABONETE LÍQUIDO ─────────────────────────────────────────────────
  // "Luminous Oils" é o nome de linha na embalagem; o manual abrevia para
  // "OILS". Um item só por tamanho, na família certa (é body wash, tarja BW).
  ['Palmolive Luminous Oils Figo e Orquídea/Abacate 250ml', 'SABONETE LÍQUIDO'],
  ['Palmolive Naturals Melancia/Framboesa 250ml', 'SABONETE LÍQUIDO'],
  ['Palmolive Luminous Oils Figo e Orquídea 650ml', 'SABONETE LÍQUIDO', true],
  ['Palmolive Naturals Camélia 650ml', 'SABONETE LÍQUIDO'],
  ['Palmolive Naturals Framboesa Refil 200ml', 'SABONETE LÍQUIDO', true],
  ['Palmolive Oils Figo e Orquídea/Abacate Refil 200ml', 'SABONETE LÍQUIDO', true],
  ['Palmolive Nutri-Milk/Jasmim Refil 900ml', 'SABONETE LÍQUIDO'],
  ['Protex Limpeza Profunda/Sérum Hialurônico 250ml', 'SABONETE LÍQUIDO'],
  // é produto Palmolive, só está posicionado no bloco visual do Protex
  ['Palmolive Smoothie Avocado/Iogurte 250ml', 'SABONETE LÍQUIDO'],
  // veio de SHAMPOO: o manual marca com a tarja BW (body wash) e coloca na
  // 4ª Prioridade PC, não na 2ª Prioridade Hair
  ['Palmolive Smoothie Cremoso e Esfoliante 250ml', 'SABONETE LÍQUIDO', true],
  ['Protex Vitamina E 650ml', 'SABONETE LÍQUIDO'],
  ['Protex Vitamina E Refil 200ml', 'SABONETE LÍQUIDO'],
  ['Protex Vitamina E Refil 900ml', 'SABONETE LÍQUIDO'],
  ['Protex Erva Doce 500ml', 'SABONETE LÍQUIDO', true],

  // ── SHAMPOO ──────────────────────────────────────────────────────────
  // No manual "SH+COND" é um cartucho único (kit), não dois itens soltos.
  // "RL" nunca é expandido no material — mantido como está lá.
  ['Palmolive Shampoo + Condicionador (kit)', 'SHAMPOO'],
  ['Darling Tília Shampoo + Condicionador (kit)', 'SHAMPOO'],
  ['Darling Cachos Shampoo 315ml — Cód. 12026', 'SHAMPOO', true],
  ['Palmolive PO RL + Underfill', 'SHAMPOO', true],
  ['Palmolive Bond Repair — Cód. 12272', 'SHAMPOO', true],
  ['Palmolive Shampoo Colágeno e Biotina 315ml — Cód. 12502', 'SHAMPOO', true],
  ['Palmolive Shampoo Hialurônico 315ml — Cód. 12271', 'SHAMPOO', true],
  ['Palmolive Kids Shampoo Todo Tipo de Cabelo (Minions) 315ml — Cód. 12724', 'SHAMPOO', true],
  ['Palmolive Kids Shampoo Cabelo Crespo (Gabby) 315ml — Cód. 12723', 'SHAMPOO', true],

  // ── CONDICIONADOR ────────────────────────────────────────────────────
  ['Darling Cachos Condicionador 315ml', 'CONDICIONADOR', true],
  ['Palmolive Kids Condicionador Todo Tipo de Cabelo (Minions) 315ml — Cód. 12722', 'CONDICIONADOR', true],
  ['Palmolive Kids Condicionador Cabelo Crespo (Gabby) 315ml — Cód. 12721', 'CONDICIONADOR', true],

  // ── DESINFETANTE PINHO SOL ───────────────────────────────────────────
  ['Pinho Sol 500ml (leve 500 pague 450)', 'DESINFETANTE PINHO SOL'],
  ['Pinho Sol 1000ml (leve 1000 pague 900)', 'DESINFETANTE PINHO SOL'],
  ['Pinho Sol 1750ml', 'DESINFETANTE PINHO SOL'],
  ['Pinho Sol Relançamento', 'DESINFETANTE PINHO SOL', true],
  ['Pinho Sol Lavanda e Melaleuca 1,75L — Cód. 12761', 'DESINFETANTE PINHO SOL', true],

  // ── AJAX E OLÁ ───────────────────────────────────────────────────────
  ['Ajax Fresh 1L', 'AJAX E OLÁ'],
  ['Olá 1L', 'AJAX E OLÁ'],
];

function montarProdutos() {
  let ordem = 0;
  return CATALOGO.map(([nome, categoria, inovacao]) => ({
    nome,
    categoria,
    imagemUrl: IMAGENS.produtos[nome] ?? null,
    canalCodigo: null, // catálogo único: vale para o canal H&S
    nivel: inovacao ? 'inovacao' : 'obrigatorio',
    ordem: ordem++,
  }));
}

/**
 * Uma ReferenciaVisual por categoria, com o planograma correspondente.
 * `nivel: 'execucao'` marca que ela deve sair no FIM do bloco, junto da
 * pergunta de execução — e não no topo, como nas outras indústrias.
 */
function montarReferencias() {
  if (!INCLUIR_PLANOGRAMAS) return [];
  const categorias = [...new Set(CATALOGO.map(([, c]) => c))];
  const refs = [];
  let ordem = 0;
  for (const categoria of categorias) {
    const id = PLANOGRAMA_POR_CATEGORIA[categoria];
    const p = id && IMAGENS.planogramas[id];
    if (!p) continue;
    refs.push({
      categoria,
      canalCodigo: null,
      nivel: 'execucao',
      imagemUrl: p.url,
      texto: p.titulo,
      ordem: ordem++,
    });
  }
  return refs;
}

async function main() {
  const ind = INDUSTRIA;

  await prisma.industria.upsert({
    where: { id: ind.id },
    update: { nome: ind.nome, emoji: ind.emoji, corHeader: ind.corHeader, ativo: true },
    create: { id: ind.id, nome: ind.nome, emoji: ind.emoji, corHeader: ind.corHeader },
  });

  await prisma.canalIndustria.deleteMany({ where: { industriaId: ind.id } });
  await prisma.canalIndustria.createMany({
    data: ind.canais.map((c) => ({ industriaId: ind.id, ...c })),
  });

  // idempotente: o catálogo vem inteiro daqui a cada execução
  await prisma.produto.deleteMany({ where: { industriaId: ind.id } });
  const produtos = montarProdutos();
  await prisma.produto.createMany({
    data: produtos.map((p) => ({
      industriaId: ind.id,
      nome: p.nome,
      categoria: p.categoria,
      imagemUrl: p.imagemUrl,
      canalCodigo: p.canalCodigo,
      nivel: p.nivel,
      obrigatorio: p.nivel !== 'inovacao',
      ordem: p.ordem,
    })),
  });

  await prisma.referenciaVisual.deleteMany({ where: { industriaId: ind.id } });
  const referencias = montarReferencias();
  if (referencias.length) {
    await prisma.referenciaVisual.createMany({
      data: referencias.map((r) => ({ industriaId: ind.id, ...r })),
    });
  }

  const cats = new Set(produtos.map((p) => p.categoria));
  const inov = produtos.filter((p) => p.nivel === 'inovacao').length;
  const comImg = produtos.filter((p) => p.imagemUrl).length;
  console.log(
    `✔ ${ind.id}: ${produtos.length} produtos em ${cats.size} categorias (${inov} inovações, ${comImg} com foto), ${referencias.length} planogramas, canal ${ind.canais[0].nome}`,
  );
}

module.exports = { INDUSTRIA, CATALOGO, montarProdutos, montarReferencias };

if (require.main === module) {
  main()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
