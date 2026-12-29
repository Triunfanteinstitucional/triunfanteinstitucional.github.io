// ════════════════════════════════════════════════════════════════════════
// MEDIX — Catálogo Medix de 14/10/2026 (luvas, esponjas, fibras, panos,
// lavanderia, sacos de lixo, mops, bambu e EPI profissional).
//
// Montada igual à Baly: catálogo único e plano, agrupado por categoria, sem
// escopo de canal (canalCodigo = null). O promotor responde SIM e NÃO e, no
// SIM, informa o preço — ver `COM_PRECO` em ChecklistFormView.vue. A visita é
// medida contra a grade inteira (`GRADE_COMPLETA` no checklist.service).
//
// Um item por código do catálogo: tamanho, cor e embalagem viram SKUs
// separados, porque é assim que estão na gôndola e o preço muda por pacote.
// Fica FORA de `PRECO_SEM_VIRGULA`: mop giratório e luvas profissionais
// passam de R$ 100, então inteiro >= 100 pode ser preço certo.
// ════════════════════════════════════════════════════════════════════════
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const INDUSTRIA = {
  id: 'medix',
  nome: 'Medix',
  emoji: '🧤',
  corHeader: 'linear-gradient(135deg, #0b3d2e 0%, #16a34a 100%)',
  canais: [
    { codigo: 'Trade', nome: 'Trade', ordem: 1 },
    { codigo: '1 a 4', nome: '1 a 4', ordem: 2 },
    { codigo: '5 a 9', nome: '5 a 9', ordem: 3 },
    { codigo: '10+', nome: '10+', ordem: 4 },
  ],
};

// [nome, categoria, foto] — foto = arquivo em frontend/public/medix/<foto>.webp,
// recortada do PDF do catálogo (uma por produto; tamanhos e cores dividem a foto).
// Na ordem do catálogo, que é a ordem dos blocos no checklist.
const CATALOGO = [
  // ── LUVAS DOMÉSTICAS ────────────────────────────────────────────
  ['Luva Multiuso Amarela P', 'LUVAS DOMÉSTICAS', 'luva-multiuso'],
  ['Luva Multiuso Amarela M', 'LUVAS DOMÉSTICAS', 'luva-multiuso'],
  ['Luva Multiuso Amarela G', 'LUVAS DOMÉSTICAS', 'luva-multiuso'],

  // ── ESPONJAS ────────────────────────────────────────────────────
  ['Esponja Verde-Amarela Multiuso 4un', 'ESPONJAS', 'esponja-verde-amarela'],
  ['Esponja Verde-Amarela Multiuso 12un', 'ESPONJAS', 'esponja-verde-amarela'],
  ['Esponja para Banho 4un', 'ESPONJAS', 'esponja-banho'],
  ['Esponja para Banho 12un', 'ESPONJAS', 'esponja-banho'],
  ['Esponja Limpeza Delicada 4un', 'ESPONJAS', 'esponja-delicada'],
  ['Esponja Limpeza Delicada 12un', 'ESPONJAS', 'esponja-delicada'],
  ['Esponja Limpeza Extrema 4un', 'ESPONJAS', 'esponja-extrema'],
  ['Esponja Limpeza Extrema 12un', 'ESPONJAS', 'esponja-extrema'],
  ['Esponja Mágica 4un', 'ESPONJAS', 'esponja-magica'],
  ['Esponja Mágica 12un', 'ESPONJAS', 'esponja-magica'],
  ['Esponja Air Fryer 4un', 'ESPONJAS', 'esponja-air-fryer'],
  ['Esponja Air Fryer 12un', 'ESPONJAS', 'esponja-air-fryer'],
  ['Esponja Não Risca 4un', 'ESPONJAS', 'esponja-nao-risca'],
  ['Esponja Não Risca 12un', 'ESPONJAS', 'esponja-nao-risca'],
  ['Esponja Espiral Metálica 1un', 'ESPONJAS', 'esponja-espiral'],

  // ── FIBRAS DE LIMPEZA ───────────────────────────────────────────
  ['Fibra Limpeza Leve 3un', 'FIBRAS DE LIMPEZA', 'fibra-leve'],
  ['Fibra Limpeza Multiuso 3un', 'FIBRAS DE LIMPEZA', 'fibra-multiuso'],
  ['Fibra Limpeza Pesada 3un', 'FIBRAS DE LIMPEZA', 'fibra-pesada'],

  // ── LAVANDERIA ──────────────────────────────────────────────────
  ['Lenço Antimanchas 20 panos', 'LAVANDERIA', 'lenco-antimanchas'],
  ['Prendedor Emborrachado 12un', 'LAVANDERIA', 'prendedor-emborrachado'],
  ['Prendedor Clássico 12un', 'LAVANDERIA', 'prendedor-classico'],
  ['Prendedor de Bambu 12un', 'LAVANDERIA', 'prendedor-bambu'],
  ['Rolo Adesivo Tira Pelos 1 rolo', 'LAVANDERIA', 'rolo-tira-pelos'],
  ['Rolo Adesivo Tira Pelos 3 rolos', 'LAVANDERIA', 'rolo-tira-pelos'],

  // ── SACOS PARA LIXO · COM ALÇA ──────────────────────────────────
  ['Saco Lixo com Alça 30L', 'SACOS PARA LIXO · COM ALÇA', 'saco-com-alca'],
  ['Saco Lixo com Alça 50L', 'SACOS PARA LIXO · COM ALÇA', 'saco-com-alca'],
  ['Saco Lixo com Alça 100L', 'SACOS PARA LIXO · COM ALÇA', 'saco-com-alca'],

  // ── SACOS PARA LIXO · SEM ALÇA ──────────────────────────────────
  ['Saco Lixo sem Alça 60un', 'SACOS PARA LIXO · SEM ALÇA', 'saco-sem-alca'],
  ['Saco Lixo sem Alça 15L', 'SACOS PARA LIXO · SEM ALÇA', 'saco-sem-alca'],
  ['Saco Lixo sem Alça 30L', 'SACOS PARA LIXO · SEM ALÇA', 'saco-sem-alca'],
  ['Saco Lixo sem Alça 50L', 'SACOS PARA LIXO · SEM ALÇA', 'saco-sem-alca'],
  ['Saco Lixo sem Alça 100L', 'SACOS PARA LIXO · SEM ALÇA', 'saco-sem-alca'],
  ['Saco Lixo sem Alça 120L', 'SACOS PARA LIXO · SEM ALÇA', 'saco-sem-alca'],

  // ── RODO E MOPS ─────────────────────────────────────────────────
  ['Rodo de Chão 40cm', 'RODO E MOPS', 'rodo'],
  ['Mop Spray 2 em 1', 'RODO E MOPS', 'mop-spray'],
  ['Refil Mop Spray 2 em 1', 'RODO E MOPS', 'refil-mop-spray'],
  ['Mop Giratório 360°', 'RODO E MOPS', 'mop-giratorio'],
  ['Refil Mop Giratório 360°', 'RODO E MOPS', 'refil-mop-giratorio'],
  ['Mop Esponja 3 em 1', 'RODO E MOPS', 'mop-esponja'],
  ['Refil Mop Esponja 3 em 1', 'RODO E MOPS', 'refil-mop-esponja'],

  // ── BAMBU ───────────────────────────────────────────────────────
  ['Espeto de Bambu 18cm', 'BAMBU', 'espeto-bambu'],
  ['Espeto de Bambu 25cm', 'BAMBU', 'espeto-bambu'],
  ['Espeto de Bambu 30cm', 'BAMBU', 'espeto-bambu'],
  ['Palitix Vareta Algodão Doce 40cm', 'BAMBU', 'vareta-algodao-doce'],
  ['Hashi 100 pares', 'BAMBU', 'hashi'],
  ['Palitix Palito de Dente 1000un', 'BAMBU', 'palito-dente'],
  ['Palito de Bambu 240un (acrílico)', 'BAMBU', 'palito-bambu'],
  ['Palito de Bambu 200un (caixinha)', 'BAMBU', 'palito-bambu'],

  // ── PANOS ───────────────────────────────────────────────────────
  ['Pano Multiuso Antibac 28x240 Azul', 'PANOS', 'pano-antibac-rolo'],
  ['Pano Multiuso Antibac 28x240 Verde', 'PANOS', 'pano-antibac-rolo'],
  ['Pano Multiuso Antibac 28x240 Laranja', 'PANOS', 'pano-antibac-rolo'],
  ['Pano Multiuso 30x25 Azul', 'PANOS', 'pano-multiuso-30x25'],
  ['Pano Multiuso 30x25 Verde', 'PANOS', 'pano-multiuso-30x25'],
  ['Pano Multiuso 30x25 Laranja', 'PANOS', 'pano-multiuso-30x25'],
  ['Pano em Rolo Reutilizável 58 panos', 'PANOS', 'pano-em-rolo'],
  ['Pano Multiuso Antibac 30x50 Azul', 'PANOS', 'pano-antibac-30x50'],
  ['Pano Multiuso Antibac 30x50 Laranja', 'PANOS', 'pano-antibac-30x50'],
  ['Pano Multiuso Antibac 30x50 Verde', 'PANOS', 'pano-antibac-30x50'],
  ['Pano de Microfibra 3un', 'PANOS', 'pano-microfibra'],
  ['Pano Amarelo Multiuso 2un', 'PANOS', 'pano-amarelo'],

  // ── TOUCAS ──────────────────────────────────────────────────────
  ['Touca Rede Preta 100un', 'TOUCAS', 'touca-rede'],
  ['Touca Sanfonada Branca 100un', 'TOUCAS', 'touca-sanfonada'],

  // ── LUVAS DESCARTÁVEIS ──────────────────────────────────────────
  ['Luva de Látex sem Pó P', 'LUVAS DESCARTÁVEIS', 'luva-latex'],
  ['Luva de Látex sem Pó M', 'LUVAS DESCARTÁVEIS', 'luva-latex'],
  ['Luva de Látex sem Pó G', 'LUVAS DESCARTÁVEIS', 'luva-latex'],
  ['Luva de Vinil sem Pó P', 'LUVAS DESCARTÁVEIS', 'luva-vinil'],
  ['Luva de Vinil sem Pó M', 'LUVAS DESCARTÁVEIS', 'luva-vinil'],
  ['Luva de Vinil sem Pó G', 'LUVAS DESCARTÁVEIS', 'luva-vinil'],
  ['Luva Thermoplast sem Pó P', 'LUVAS DESCARTÁVEIS', 'luva-thermoplast'],
  ['Luva Thermoplast sem Pó M', 'LUVAS DESCARTÁVEIS', 'luva-thermoplast'],
  ['Luva Thermoplast sem Pó G', 'LUVAS DESCARTÁVEIS', 'luva-thermoplast'],
  ['Luva de Nitrilo Preta P', 'LUVAS DESCARTÁVEIS', 'luva-nitrilo'],
  ['Luva de Nitrilo Preta M', 'LUVAS DESCARTÁVEIS', 'luva-nitrilo'],
  ['Luva de Nitrilo Preta G', 'LUVAS DESCARTÁVEIS', 'luva-nitrilo'],

  // ── LUVAS PROFISSIONAIS ─────────────────────────────────────────
  ['Luva RingCut Aço P', 'LUVAS PROFISSIONAIS', 'luva-ringcut'],
  ['Luva RingCut Aço M', 'LUVAS PROFISSIONAIS', 'luva-ringcut'],
  ['Luva RingCut Aço G', 'LUVAS PROFISSIONAIS', 'luva-ringcut'],
  ['Luva FoodC5 Anticorte P', 'LUVAS PROFISSIONAIS', 'luva-foodc5'],
  ['Luva FoodC5 Anticorte M', 'LUVAS PROFISSIONAIS', 'luva-foodc5'],
  ['Luva FoodC5 Anticorte G', 'LUVAS PROFISSIONAIS', 'luva-foodc5'],
  ['Luva FoodC5 Anticorte GG', 'LUVAS PROFISSIONAIS', 'luva-foodc5'],
  ['Luva WinterPro M', 'LUVAS PROFISSIONAIS', 'luva-winterpro'],
  ['Luva WinterPro G', 'LUVAS PROFISSIONAIS', 'luva-winterpro'],
  ['Luva WinterPro GG', 'LUVAS PROFISSIONAIS', 'luva-winterpro'],
];

/** Catálogo plano: uma linha por SKU, sem escopo de canal (igual Baly). */
function montarProdutos() {
  let ordem = 0;
  return CATALOGO.map(([nome, categoria, foto]) => ({
    nome,
    categoria,
    imagemUrl: `/medix/${foto}.webp`,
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
