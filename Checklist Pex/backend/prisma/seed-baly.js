// ════════════════════════════════════════════════════════════════════════
// BALY — Portfólio Baly Brasil (energéticos, isotônico, proteico, kids,
// alcoólicos), levantamento de agosto/2026.
//
// Montada igual à Bombril/Arcor/Sakura: catálogo único e plano, agrupado por
// categoria. Os produtos NÃO são escopados por canal (canalCodigo = null) — o
// canal é apenas um campo do formulário, com a lista padrão das outras
// indústrias. A indústria vive só no banco (Industria + CanalIndustria +
// Produto) e é servida pelas telas genéricas /industrias/baly/checklist
// e /dashboard.
//
// Diferença de comportamento em relação à Bombril: aqui o promotor responde
// SIM **e** NÃO (a Bombril usa só SIM, com o não preenchido contando como
// ausência). Quando marca SIM, o checklist pede o preço — ver `COM_PRECO` em
// ChecklistFormView.vue, onde 'baly' foi adicionado.
//
// Agrupamento escolhido com o time: LINHA + EMBALAGEM. O preço da Baly muda
// por tamanho, então cada bloco do checklist é um formato de gôndola e cada
// item dentro dele é um sabor. Antes de todos eles vem o bloco ENERGÉTICO, com
// uma resposta agregada por formato.
// ════════════════════════════════════════════════════════════════════════
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const INDUSTRIA = {
  id: 'baly',
  nome: 'Baly',
  emoji: '⚡',
  corHeader: 'linear-gradient(135deg, #0b1220 0%, #1f6feb 100%)',
  canais: [
    { codigo: 'Trade', nome: 'Trade', ordem: 1 },
    { codigo: '1 a 4', nome: '1 a 4', ordem: 2 },
    { codigo: '5 a 9', nome: '5 a 9', ordem: 3 },
    { codigo: '10+', nome: '10+', ordem: 4 },
  ],
};

// [nome, categoria]
// A ordem da lista é a ordem em que os blocos aparecem no checklist: cada
// formato vem com o tradicional seguido do zero açúcar (250ml trad → 250ml zero
// → 473ml trad → 473ml zero → 1L trad → 1L zero → 2L), que é como o promotor
// confere a prateleira — pega o tamanho e olha as duas versões lado a lado.
// Só então vêm as edições especiais e as demais linhas da companhia.
const CATALOGO = [
  // ── ENERGÉTICO (agrupado) ──────────────────────────────────────────
  // Uma resposta por formato: o promotor diz SIM/NÃO (e o preço) para o bloco
  // inteiro antes de descer ao detalhe sabor a sabor. Os nomes repetem os dos
  // blocos detalhados logo abaixo — é proposital, são duas leituras da mesma
  // gôndola: a agregada, rápida, e a analítica, item a item.
  ['ENERGÉTICO TRADICIONAL · LATA 250ML', 'ENERGÉTICO'],
  ['ZERO AÇÚCAR · LATA 250ML', 'ENERGÉTICO'],
  ['ENERGÉTICO TRADICIONAL · LATA 473ML', 'ENERGÉTICO'],
  ['ZERO AÇÚCAR · LATA 473ML', 'ENERGÉTICO'],
  ['ENERGÉTICO TRADICIONAL · GARRAFA 1L', 'ENERGÉTICO'],
  ['ZERO AÇÚCAR · GARRAFA 1L', 'ENERGÉTICO'],
  ['ENERGÉTICO TRADICIONAL · GARRAFA 2L', 'ENERGÉTICO'],

  // ── ENERGÉTICO TRADICIONAL · LATA 250ML ───────────────────────────
  ['Baly Tradicional 250ml', 'ENERGÉTICO TRADICIONAL · LATA 250ML'],
  ['Baly Tropical 250ml', 'ENERGÉTICO TRADICIONAL · LATA 250ML'],
  ['Baly Melancia 250ml', 'ENERGÉTICO TRADICIONAL · LATA 250ML'],
  ['Baly Maçã Verde 250ml', 'ENERGÉTICO TRADICIONAL · LATA 250ML'],
  ['Baly Morango com Pêssego 250ml', 'ENERGÉTICO TRADICIONAL · LATA 250ML'],
  ['Baly Cereja 250ml', 'ENERGÉTICO TRADICIONAL · LATA 250ML'],
  ['Baly Açaí com Guaraná 250ml', 'ENERGÉTICO TRADICIONAL · LATA 250ML'],

  // ── ZERO AÇÚCAR · LATA 250ML (8 sabores) ──────────────────────────
  ['Baly Tradicional Zero 250ml', 'ZERO AÇÚCAR · LATA 250ML'],
  ['Baly Tropical Zero 250ml', 'ZERO AÇÚCAR · LATA 250ML'],
  ['Baly Melancia Zero 250ml', 'ZERO AÇÚCAR · LATA 250ML'],
  ['Baly Maçã Verde Zero 250ml', 'ZERO AÇÚCAR · LATA 250ML'],
  ['Baly Morango com Pêssego Zero 250ml', 'ZERO AÇÚCAR · LATA 250ML'],
  ['Baly Abacaxi com Hortelã Zero 250ml', 'ZERO AÇÚCAR · LATA 250ML'],
  ['Baly Frutas Vermelhas Zero 250ml', 'ZERO AÇÚCAR · LATA 250ML'],
  ['Baly Açaí com Guaraná Zero 250ml', 'ZERO AÇÚCAR · LATA 250ML'],

  // ── ENERGÉTICO TRADICIONAL · LATA 473ML ───────────────────────────
  ['Baly Tradicional 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Tropical 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Melancia 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Maçã Verde 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Morango com Pêssego 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Abacaxi com Hortelã 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Cereja 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Coco com Açaí 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Açaí com Guaraná 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Blueberry 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Frutas Vermelhas 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],
  ['Baly Limão 473ml', 'ENERGÉTICO TRADICIONAL · LATA 473ML'],

  // ── ZERO AÇÚCAR · LATA 473ML (10 sabores) ─────────────────────────
  ['Baly Tradicional Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],
  ['Baly Tropical Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],
  ['Baly Melancia Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],
  ['Baly Maçã Verde Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],
  ['Baly Morango com Pêssego Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],
  ['Baly Abacaxi com Hortelã Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],
  ['Baly Frutas Vermelhas Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],
  ['Baly Açaí com Guaraná Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],
  ['Baly Coco com Açaí Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],
  ['Baly Cereja Zero 473ml', 'ZERO AÇÚCAR · LATA 473ML'],

  // ── ENERGÉTICO TRADICIONAL · GARRAFA 1L ───────────────────────────
  ['Baly Tradicional 1L', 'ENERGÉTICO TRADICIONAL · GARRAFA 1L'],
  ['Baly Tropical 1L', 'ENERGÉTICO TRADICIONAL · GARRAFA 1L'],
  ['Baly Melancia 1L', 'ENERGÉTICO TRADICIONAL · GARRAFA 1L'],
  ['Baly Maçã Verde 1L', 'ENERGÉTICO TRADICIONAL · GARRAFA 1L'],
  ['Baly Morango com Pêssego 1L', 'ENERGÉTICO TRADICIONAL · GARRAFA 1L'],

  // ── ZERO AÇÚCAR · GARRAFA 1L (8 sabores) ──────────────────────────
  ['Baly Tradicional Zero 1L', 'ZERO AÇÚCAR · GARRAFA 1L'],
  ['Baly Tropical Zero 1L', 'ZERO AÇÚCAR · GARRAFA 1L'],
  ['Baly Melancia Zero 1L', 'ZERO AÇÚCAR · GARRAFA 1L'],
  ['Baly Maçã Verde Zero 1L', 'ZERO AÇÚCAR · GARRAFA 1L'],
  ['Baly Morango com Pêssego Zero 1L', 'ZERO AÇÚCAR · GARRAFA 1L'],
  ['Baly Abacaxi com Hortelã Zero 1L', 'ZERO AÇÚCAR · GARRAFA 1L'],
  ['Baly Frutas Vermelhas Zero 1L', 'ZERO AÇÚCAR · GARRAFA 1L'],
  ['Baly Açaí com Guaraná Zero 1L', 'ZERO AÇÚCAR · GARRAFA 1L'],

  // ── ENERGÉTICO TRADICIONAL · GARRAFA 2L ───────────────────────────
  // A 2L fecha o bloco de bebida: é a última gôndola da rota e não tem
  // versão zero açúcar no portfólio.
  ['Baly Tradicional 2L', 'ENERGÉTICO TRADICIONAL · GARRAFA 2L'],
  ['Baly Tropical 2L', 'ENERGÉTICO TRADICIONAL · GARRAFA 2L'],
  ['Baly Melancia 2L', 'ENERGÉTICO TRADICIONAL · GARRAFA 2L'],
  ['Baly Maçã Verde 2L', 'ENERGÉTICO TRADICIONAL · GARRAFA 2L'],
  ['Baly Morango com Pêssego 2L', 'ENERGÉTICO TRADICIONAL · GARRAFA 2L'],
  ['Baly Abacaxi com Hortelã 2L', 'ENERGÉTICO TRADICIONAL · GARRAFA 2L'],
  ['Baly Coco com Açaí 2L', 'ENERGÉTICO TRADICIONAL · GARRAFA 2L'],
  ['Baly Tubaína 2L', 'ENERGÉTICO TRADICIONAL · GARRAFA 2L'],

  // ── EDIÇÕES ESPECIAIS E COLABORAÇÕES ──────────────────────────────
  // Todas sem álcool. Caipirinha do Brasil é a edição limitada da Copa 2026.
  ['Baly Gamer Redragon Morango e Pêssego Zero 473ml', 'EDIÇÕES ESPECIAIS'],
  ['Baly Freegells Cereja 473ml', 'EDIÇÕES ESPECIAIS'],
  ['Baly Celebre Floripa 473ml', 'EDIÇÕES ESPECIAIS'],
  ['Baly Caipirinha do Brasil 250ml', 'EDIÇÕES ESPECIAIS'],
  ['Baly Caipirinha do Brasil 473ml', 'EDIÇÕES ESPECIAIS'],
  ['Baly Caipirinha do Brasil 1L', 'EDIÇÕES ESPECIAIS'],

  // ── BALY HIDRATE · ISOTÔNICO ──────────────────────────────────────
  ['Baly Hidrate Frutas Amarelas do Brasil', 'BALY HIDRATE · ISOTÔNICO'],
  ['Baly Hidrate Limão', 'BALY HIDRATE · ISOTÔNICO'],
  ['Baly Hidrate Tangerina', 'BALY HIDRATE · ISOTÔNICO'],
  ['Baly Hidrate Frutas Vermelhas', 'BALY HIDRATE · ISOTÔNICO'],

  // ── BALY MUSCLE · ENERGÉTICO PROTEICO ─────────────────────────────
  ['Baly Muscle Protein Tropical', 'BALY MUSCLE · PROTEICO'],

  // ── BALY KIDS · SUPLEMENTO VITAMÍNICO ─────────────────────────────
  // Sem taurina e sem cafeína.
  ['Baly Kids Laranja', 'BALY KIDS · SUPLEMENTO'],
  ['Baly Kids Morango', 'BALY KIDS · SUPLEMENTO'],
  ['Baly Kids Tutti Frutti', 'BALY KIDS · SUPLEMENTO'],
  ['Baly Kids Uva', 'BALY KIDS · SUPLEMENTO'],
  ['Baly Kids Melancia', 'BALY KIDS · SUPLEMENTO'],

  // ── INTENCION · ALCOÓLICOS ────────────────────────────────────────
  ['Intencion Vodka em Lata', 'INTENCION · ALCOÓLICOS'],
  ['Intencion Ice Limão do Brasil', 'INTENCION · ALCOÓLICOS'],

  // ── BALY BIER · CERVEJA ───────────────────────────────────────────
  ['Baly Bier', 'BALY BIER · CERVEJA'],
];

/** Catálogo plano: uma linha por SKU, sem escopo de canal (igual Bombril). */
function montarProdutos() {
  let ordem = 0;
  return CATALOGO.map(([nome, categoria]) => ({
    nome,
    categoria,
    imagemUrl: null,
    canalCodigo: null,
    nivel: 'obrigatorio',
    ordem: ordem++,
  }));
}

async function main() {
  const ind = INDUSTRIA;

  await prisma.industria.upsert({
    where: { id: ind.id },
    update: { nome: ind.nome, emoji: ind.emoji, corHeader: ind.corHeader, ativo: true },
    create: { id: ind.id, nome: ind.nome, emoji: ind.emoji, corHeader: ind.corHeader },
  });

  for (const canal of ind.canais) {
    await prisma.canalIndustria.upsert({
      where: { industriaId_codigo: { industriaId: ind.id, codigo: canal.codigo } },
      update: { nome: canal.nome, ordem: canal.ordem },
      create: { industriaId: ind.id, codigo: canal.codigo, nome: canal.nome, ordem: canal.ordem },
    });
  }

  // Idempotente: o catálogo vem inteiro daqui a cada execução.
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
      obrigatorio: p.nivel === 'obrigatorio',
      ordem: p.ordem,
    })),
  });

  const categorias = new Set(produtos.map((p) => p.categoria)).size;
  console.log(
    `✔ ${ind.id}: ${produtos.length} produtos em ${categorias} categorias, ${ind.canais.length} canais`,
  );
}

module.exports = { INDUSTRIA, CATALOGO, montarProdutos };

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
