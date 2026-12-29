// ════════════════════════════════════════════════════════════════════════
// MIOLO — Pesquisa de gôndola, 8 SKUs (Paraná 2027 · GGI).
// Fonte: PESQUISA_RUDINEI/Miolo_Pesquisa_Merchandising_Guia_Amostra_Aleatoria.pdf
//
// Montada igual à Medix: catálogo único e plano, sem escopo de canal. O
// promotor marca SIM no rótulo que encontrou e informa o preço de gôndola —
// ver `COM_PRECO` em ChecklistFormView.vue. Fica FORA de `GRADE_COMPLETA`:
// loja sem Miolo é resultado válido da pesquisa, não falta de execução.
// Vale para todas as filiais.
// ════════════════════════════════════════════════════════════════════════
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const INDUSTRIA = {
  id: 'miolo',
  nome: 'Pesquisa de Vinhos',
  emoji: '🍷',
  corHeader: 'linear-gradient(135deg, #3b0a1a 0%, #8b1e3f 100%)',
  canais: [
    { codigo: 'Trade', nome: 'Trade', ordem: 1 },
    { codigo: '1 a 4', nome: '1 a 4', ordem: 2 },
    { codigo: '5 a 9', nome: '5 a 9', ordem: 3 },
    { codigo: '10+', nome: '10+', ordem: 4 },
  ],
};

const CATEGORIA = 'VINHOS E ESPUMANTES';

// [nome, código] — foto = frontend/public/miolo/<código>.webp, recortada do PDF.
// Na ordem da página 1 do guia. Sem marca no nome (pedido do Fernando, 18/11/2026).
// Os dois Espumante Brut (Terranova 8156 e Almadén 11831) só diferem pelo
// ​ invisível no fim do 2º: o checklist usa o nome como chave do item.
const CATALOGO = [
  ['Cabernet Sauvignon 750ml', '11804'],
  ['Cabernet Suave 750ml', '8949'],
  ['Seleção Cabernet/Merlot 750ml', '5461'],
  ['Seleção Rosé 750ml', '7590'],
  ['Reserva Cabernet Sauvignon 750ml', '7726'],
  ['Espumante Brut 750ml', '8156'],
  ['Espumante Brut 750ml​', '11831'],
  ['Moscatel Frisante Blanc 750ml', '13054'],
];

function montarProdutos() {
  return CATALOGO.map(([nome, codigo], ordem) => ({
    nome,
    categoria: CATEGORIA,
    imagemUrl: `/miolo/${codigo}.webp`,
    canalCodigo: null,
    nivel: 'obrigatorio',
    ordem,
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
      obrigatorio: true,
      ordem: p.ordem,
    })),
  });

  console.log(`✔ ${ind.id}: ${produtos.length} produtos, ${ind.canais.length} canais`);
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
