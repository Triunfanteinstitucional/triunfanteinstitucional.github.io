const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// fonte = nome "limpo" (sem prefixo [codigo]) do produto AS para reaproveitar a imagem.
const MAPA = {
  'Limpador Perfumado UAU Chá Branco 1L': 'Limpador Perfumado UAU Chá Branco',
  'Limpador Perfumado UAU Flores Vermelhas 1L': 'Limpador Perfumado UAU Flores Vermelhas',
  'Limpador Perfumado UAU Chá Branco 500ml': 'Limpador Perfumado UAU Chá Branco',
  'Limpador Perfumado UAU Flores Vermelhas 500ml': 'Limpador Perfumado UAU Flores Vermelhas',
  'Essência Concentrada UAU Chá Branco 130ml': 'Essência Concentrada UAU Rosa e Chá Branco',
  'Essência Concentrada UAU Flor de Algodão 130ml': 'Essência Concentrada UAU Flor de Algodão',
  'Essência Concentrada UAU Rosas Vermelhas 130ml': 'Essência Concentrada UAU Rosas Vermelhas',
  'Multiuso UAU Chá Branco 500ml': 'Multiuso UAU Perfumes Chá Branco 500ml',
  'Multiuso UAU Rosas e Sedução 500ml': 'Multiuso UAU Perfumes Rosas e Sedução 500ml',
  'Multiuso UAU Ação Clareadora 500ml': 'Multiuso UAU Ação Clareadora 500ml',
  'Cloro Ativo UAU 5 em 1': 'Cloro Ativo UAU Gatilho',
  'Desengordurante UAU Limão': 'Desengordurante UAU Cozinha Limão',
  'Lava Roupas UAU Coco e Vanilla 1,7L': 'Lava Roupas UAU Perfumes Coco e Vanilla 750ml',
  'Lava Roupas UAU Chá Branco 2,7L': 'Lava Roupas UAU Perfumes Chá Branco 2.7L',
  'Lava Roupas UAU Rosas e Sedução 3L': 'Lava Roupas UAU Perfumes Rosas e Sedução 5L',
  'Amaciante Conc. UAU Chá Branco 450ml': 'Amaciante Conc. UAU Perfume Chá Branco 450ml',
  'Amaciante Conc. UAU Chá Branco 950ml': 'Amaciante Conc. UAU Perfume Chá Branco 450ml',
  'Amaciante Conc. UAU Rosas e Sedução 500ml': 'Amaciante Conc. UAU Rosas e Sedução 500ml',
  'Amaciante Conc. UAU Rosas e Sedução 1L': 'Amaciante Conc. UAU Rosas e Sedução 500ml',
  'Desinfetante Pinho UAU Tradicional 500ml': 'Desinfetante Pinho UAU',
  'Desinfetante Pinho UAU Tradicional 1L': 'Desinfetante Pinho UAU',
  'Desinfetante Antibac UAU Flores Vermelhas 1L': 'Desinfetante Antibac UAU Flores e Frutas Vermelhas 1L',
  'Desinfetante Pinho UAU Lavanda 500ml': 'Desinfetante Pinho UAU Lavanda',
  'Desinfetante Pinho UAU Lavanda 1L': 'Desinfetante Pinho UAU Lavanda',
  'Cera Líquida Ingleza Maxx Incolor 750ml': 'Cera Líquida Ingleza Maxx Incolor',
  'Cera Calçado Ingleza Preta 95ml': 'Cera Calçado Ingleza Preta',
  'Cera Calçado Ingleza Marrom 95ml': 'Cera Calçado Ingleza Marrom',
  'Cera Líquida Ingleza Maxx Vermelha 750ml': 'Cera Líquida Ingleza Maxx Vermelha',
  'Lustra Móveis UAU Rosas e Sedução': 'Lustra Móveis UAU Rosas e Sedução',
  'Lustra Móveis UAU Lavanda': 'Lustra Móveis UAU Lavanda e Rosas 200ml',
  'Limpa Pisos UAU Laminados': 'Limpa Pisos UAU Laminado',
  'Limpa Pisos UAU Porcelanato': 'Limpa Pisos UAU Porcelanato e Cerâmica',
  'Limpa Pisos UAU Ação Clareadora': 'Limpa Pisos UAU Ação Clareadora',
};

// remove prefixo "[codigo] " do nome
const limpo = (nome) => nome.replace(/^\[[^\]]*\]\s*/, '').normalize('NFC');

(async () => {
  const industriaId = 'uau';
  const asItems = await prisma.produto.findMany({ where: { industriaId, canalCodigo: 'AS' } });
  const imgPorNomeLimpo = new Map(asItems.map((p) => [limpo(p.nome), p.imagemUrl]));

  const varejo = await prisma.produto.findMany({ where: { industriaId, canalCodigo: 'Varejo' } });
  let ok = 0;
  let faltando = [];
  for (const v of varejo) {
    const fonte = MAPA[v.nome];
    const img = fonte ? imgPorNomeLimpo.get(fonte.normalize('NFC')) ?? null : null;
    if (!img) { faltando.push(v.nome + (fonte ? ' (fonte nao encontrada: ' + fonte + ')' : ' (sem mapa)')); continue; }
    await prisma.produto.update({ where: { id: v.id }, data: { imagemUrl: img } });
    ok++;
  }
  console.log('imagens aplicadas:', ok, '/', varejo.length);
  if (faltando.length) console.log('SEM IMAGEM:', JSON.stringify(faltando, null, 2));
  await prisma.$disconnect();
})().catch(async (e) => { console.error('ERRO:', e.message); await prisma.$disconnect(); process.exit(1); });
