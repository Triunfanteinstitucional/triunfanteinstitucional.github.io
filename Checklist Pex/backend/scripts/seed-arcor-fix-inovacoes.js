const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  const industriaId = 'arcor';

  // 1) corrige nomes para o nome oficial real + adiciona imagem
  const correcoes = [
    {
      nomeAtual: 'Arcor Block Pistache 38g',
      nomeNovo: 'Block Dubai Style Pistache 165g',
      imagemUrl: '/arcor/block-dubai-style-pistache.jpg',
    },
    {
      nomeAtual: 'Bon o Bon Supreme Avelã',
      nomeNovo: 'Bon o Bon Supreme Avelã 144g',
      imagemUrl: '/arcor/bon-o-bon-supreme-avela.jpg',
    },
    {
      nomeAtual: 'Choco Biscuit Pistache 36X95g',
      nomeNovo: 'Choco Biscuit Pistache 76g',
      imagemUrl: '/arcor/choco-biscuit-pistache.jpg',
    },
  ];

  for (const c of correcoes) {
    const existente = await prisma.produto.findFirst({
      where: { industriaId, canalCodigo: null, nome: c.nomeAtual },
    });
    if (!existente) {
      console.log('NÃO ENCONTRADO:', c.nomeAtual);
      continue;
    }
    await prisma.produto.update({
      where: { id: existente.id },
      data: { nome: c.nomeNovo, imagemUrl: c.imagemUrl },
    });
    console.log('corrigido:', c.nomeAtual, '->', c.nomeNovo);
  }

  // 2) cria o Beijinho que faltava (3º sabor da linha Choco Biscuit)
  const maxOrdemRow = await prisma.produto.findFirst({
    where: { industriaId },
    orderBy: { ordem: 'desc' },
  });
  const ordem = (maxOrdemRow?.ordem ?? 0) + 1;

  const nomeBeijinho = 'Choco Biscuit Beijinho 76g';
  const jaExiste = await prisma.produto.findFirst({
    where: { industriaId, canalCodigo: null, nome: nomeBeijinho },
  });
  if (!jaExiste) {
    await prisma.produto.create({
      data: {
        industriaId,
        nome: nomeBeijinho,
        categoria: 'Bon o Bon — Biscoito',
        imagemUrl: '/arcor/choco-biscuit-beijinho.jpg',
        canalCodigo: null,
        nivel: 'recomendado',
        obrigatorio: false,
        ordem,
        ativo: true,
      },
    });
    console.log('criado:', nomeBeijinho);
  } else {
    console.log('já existia:', nomeBeijinho);
  }

  await prisma.$disconnect();
})().catch(async (e) => {
  console.error('ERRO:', e.message);
  await prisma.$disconnect();
  process.exit(1);
});
