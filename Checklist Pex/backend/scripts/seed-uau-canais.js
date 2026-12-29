const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Itens do Varejo Tradicional (lâmina Mix UAU 2026). nivel: 'obrigatorio' = MÍNIMO, 'recomendado' = IDEAL.
// fonte = nome de um produto AS existente para reaproveitar a imagem (null se não houver correspondência).
const VAREJO = [
  // Limpador Perfumado
  { cat: 'Limpador Perfumado', nome: 'Limpador Perfumado UAU Chá Branco 1L', nivel: 'obrigatorio', fonte: 'Limpador Perfumado UAU Chá Branco' },
  { cat: 'Limpador Perfumado', nome: 'Limpador Perfumado UAU Flores Vermelhas 1L', nivel: 'obrigatorio', fonte: 'Limpador Perfumado UAU Flores Vermelhas' },
  { cat: 'Limpador Perfumado', nome: 'Limpador Perfumado UAU Chá Branco 500ml', nivel: 'obrigatorio', fonte: 'Limpador Perfumado UAU Chá Branco' },
  { cat: 'Limpador Perfumado', nome: 'Limpador Perfumado UAU Flores Vermelhas 500ml', nivel: 'recomendado', fonte: 'Limpador Perfumado UAU Flores Vermelhas' },
  // Essência Concentrada
  { cat: 'Essência Concentrada', nome: 'Essência Concentrada UAU Chá Branco 130ml', nivel: 'obrigatorio', fonte: 'Essência Concentrada UAU Rosa e Chá Branco' },
  { cat: 'Essência Concentrada', nome: 'Essência Concentrada UAU Flor de Algodão 130ml', nivel: 'obrigatorio', fonte: 'Essência Concentrada UAU Flor de Algodão' },
  { cat: 'Essência Concentrada', nome: 'Essência Concentrada UAU Rosas Vermelhas 130ml', nivel: 'recomendado', fonte: 'Essência Concentrada UAU Rosas Vermelhas' },
  // Multiuso
  { cat: 'Multiuso', nome: 'Multiuso UAU Chá Branco 500ml', nivel: 'obrigatorio', fonte: 'Multiuso UAU Perfumes Chá Branco 500ml' },
  { cat: 'Multiuso', nome: 'Multiuso UAU Rosas e Sedução 500ml', nivel: 'obrigatorio', fonte: 'Multiuso UAU Perfumes Rosas e Sedução 500ml' },
  { cat: 'Multiuso', nome: 'Multiuso UAU Lavanda 500ml', nivel: 'recomendado', fonte: null },
  { cat: 'Multiuso', nome: 'Multiuso UAU Ação Clareadora 500ml', nivel: 'recomendado', fonte: 'Multiuso UAU Ação Clareadora 500ml' },
  // Banheiro
  { cat: 'Banheiro', nome: 'Cloro Ativo UAU 5 em 1', nivel: 'obrigatorio', fonte: 'Cloro Ativo UAU Gatilho' },
  // Desengordurante
  { cat: 'Desengordurante', nome: 'Desengordurante UAU Limão', nivel: 'obrigatorio', fonte: 'Desengordurante UAU Cozinha Limão' },
  // Lava Roupas
  { cat: 'Lava Roupas', nome: 'Lava Roupas UAU Coco e Vanilla 1,7L', nivel: 'obrigatorio', fonte: 'Lava Roupas UAU Perfumes Coco e Vanilla 750ml' },
  { cat: 'Lava Roupas', nome: 'Lava Roupas UAU Chá Branco 2,7L', nivel: 'obrigatorio', fonte: 'Lava Roupas UAU Perfumes Chá Branco 2.7L' },
  { cat: 'Lava Roupas', nome: 'Lava Roupas UAU Rosas e Sedução 3L', nivel: 'recomendado', fonte: 'Lava Roupas UAU Perfumes Rosas e Sedução 5L' },
  // Amaciante
  { cat: 'Amaciante', nome: 'Amaciante Conc. UAU Chá Branco 450ml', nivel: 'obrigatorio', fonte: 'Amaciante Conc. UAU Perfume Chá Branco 450ml' },
  { cat: 'Amaciante', nome: 'Amaciante Conc. UAU Chá Branco 950ml', nivel: 'obrigatorio', fonte: 'Amaciante Conc. UAU Perfume Chá Branco 450ml' },
  { cat: 'Amaciante', nome: 'Amaciante Conc. UAU Rosas e Sedução 500ml', nivel: 'recomendado', fonte: 'Amaciante Conc. UAU Rosas e Sedução 500ml' },
  { cat: 'Amaciante', nome: 'Amaciante Conc. UAU Rosas e Sedução 1L', nivel: 'recomendado', fonte: 'Amaciante Conc. UAU Rosas e Sedução 500ml' },
  // Desinfetante
  { cat: 'Desinfetante', nome: 'Desinfetante Pinho UAU Tradicional 500ml', nivel: 'obrigatorio', fonte: 'Desinfetante Pinho UAU' },
  { cat: 'Desinfetante', nome: 'Desinfetante Pinho UAU Tradicional 1L', nivel: 'obrigatorio', fonte: 'Desinfetante Pinho UAU' },
  { cat: 'Desinfetante', nome: 'Desinfetante Antibac UAU Flores Vermelhas 1L', nivel: 'obrigatorio', fonte: 'Desinfetante Antibac UAU Flores e Frutas Vermelhas 1L' },
  { cat: 'Desinfetante', nome: 'Desinfetante Pinho UAU Lavanda 500ml', nivel: 'recomendado', fonte: 'Desinfetante Pinho UAU Lavanda' },
  { cat: 'Desinfetante', nome: 'Desinfetante Pinho UAU Lavanda 1L', nivel: 'recomendado', fonte: 'Desinfetante Pinho UAU Lavanda' },
  // Cera Líquida/Calçados
  { cat: 'Cera Líquida/Calçados', nome: 'Cera Líquida Ingleza Maxx Incolor 750ml', nivel: 'obrigatorio', fonte: 'Cera Líquida Ingleza Maxx Incolor' },
  { cat: 'Cera Líquida/Calçados', nome: 'Cera Calçado Ingleza Preta 95ml', nivel: 'obrigatorio', fonte: 'Cera Calçado Ingleza Preta' },
  { cat: 'Cera Líquida/Calçados', nome: 'Cera Calçado Ingleza Marrom 95ml', nivel: 'obrigatorio', fonte: 'Cera Calçado Ingleza Marrom' },
  { cat: 'Cera Líquida/Calçados', nome: 'Cera Líquida Ingleza Maxx Vermelha 750ml', nivel: 'recomendado', fonte: 'Cera Líquida Ingleza Maxx Vermelha' },
  // Lustra Móveis
  { cat: 'Lustra Móveis', nome: 'Lustra Móveis UAU Rosas e Sedução', nivel: 'obrigatorio', fonte: 'Lustra Móveis UAU Rosas e Sedução' },
  { cat: 'Lustra Móveis', nome: 'Lustra Móveis UAU Lavanda', nivel: 'obrigatorio', fonte: 'Lustra Móveis UAU Lavanda e Rosas 200ml' },
  // Limpa Pisos
  { cat: 'Limpa Pisos', nome: 'Limpa Pisos UAU Laminados', nivel: 'obrigatorio', fonte: 'Limpa Pisos UAU Laminado' },
  { cat: 'Limpa Pisos', nome: 'Limpa Pisos UAU Porcelanato', nivel: 'obrigatorio', fonte: 'Limpa Pisos UAU Porcelanato e Cerâmica' },
  { cat: 'Limpa Pisos', nome: 'Limpa Pisos UAU Ação Clareadora', nivel: 'obrigatorio', fonte: 'Limpa Pisos UAU Ação Clareadora' },
];

(async () => {
  const industriaId = 'uau';

  // 0) mapa de imagens dos produtos AS existentes (por nome)
  const existentes = await prisma.produto.findMany({ where: { industriaId } });
  const imgPorNome = new Map(existentes.map((p) => [p.nome, p.imagemUrl]));

  // 1) marca os 80 itens atuais como Canal AS
  const rAS = await prisma.produto.updateMany({
    where: { industriaId, canalCodigo: null },
    data: { canalCodigo: 'AS' },
  });
  console.log('itens marcados como AS:', rAS.count);

  // 2) recria os canais: remove antigos, cria AS + Varejo
  await prisma.canalIndustria.deleteMany({ where: { industriaId } });
  await prisma.canalIndustria.createMany({
    data: [
      { industriaId, codigo: 'AS', nome: 'Canal AS', ordem: 1 },
      { industriaId, codigo: 'Varejo', nome: 'Varejo Tradicional', ordem: 2 },
    ],
  });
  console.log('canais recriados: AS, Varejo');

  // 3) cria os itens do Varejo
  const maxOrdemRow = await prisma.produto.findFirst({ where: { industriaId }, orderBy: { ordem: 'desc' } });
  let ordem = (maxOrdemRow?.ordem ?? 0) + 1;
  let criados = 0;
  let semImagem = [];
  for (const item of VAREJO) {
    const imagemUrl = item.fonte ? imgPorNome.get(item.fonte) ?? null : null;
    if (!imagemUrl) semImagem.push(item.nome);
    const jaExiste = await prisma.produto.findFirst({
      where: { industriaId, canalCodigo: 'Varejo', nome: item.nome },
    });
    if (jaExiste) {
      await prisma.produto.update({
        where: { id: jaExiste.id },
        data: { categoria: item.cat, nivel: item.nivel, imagemUrl },
      });
      console.log('atualizado:', item.nome);
      continue;
    }
    await prisma.produto.create({
      data: {
        industriaId,
        nome: item.nome,
        categoria: item.cat,
        imagemUrl,
        canalCodigo: 'Varejo',
        nivel: item.nivel,
        obrigatorio: item.nivel === 'obrigatorio',
        ordem: ordem++,
        ativo: true,
      },
    });
    criados++;
  }
  console.log('itens Varejo criados:', criados, '/', VAREJO.length);
  if (semImagem.length) console.log('SEM IMAGEM (deixados null):', JSON.stringify(semImagem));

  await prisma.$disconnect();
})().catch(async (e) => {
  console.error('ERRO:', e.message);
  await prisma.$disconnect();
  process.exit(1);
});
