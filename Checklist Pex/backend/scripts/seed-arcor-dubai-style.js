const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const NOVOS = [
  { nome: 'Block Dubai Style Avelã 165g', categoria: 'Arcor — Block', imagemUrl: '/arcor/block-dubai-style-avela.jpg' },
  { nome: 'Block Dubai Style Paçoca Cremosa 165g', categoria: 'Arcor — Block', imagemUrl: '/arcor/block-dubai-style-pacoca.jpg' },
];

(async () => {
  const industriaId = 'arcor';
  const maxOrdemRow = await prisma.produto.findFirst({ where: { industriaId }, orderBy: { ordem: 'desc' } });
  let ordem = (maxOrdemRow?.ordem ?? 0) + 1;

  for (const { nome, categoria, imagemUrl } of NOVOS) {
    const existente = await prisma.produto.findFirst({ where: { industriaId, canalCodigo: null, nome } });
    if (existente) {
      console.log('já existia:', nome);
      continue;
    }
    await prisma.produto.create({
      data: {
        industriaId,
        nome,
        categoria,
        imagemUrl,
        canalCodigo: null,
        nivel: 'recomendado',
        obrigatorio: false,
        ordem: ordem++,
        ativo: true,
      },
    });
    console.log('criado:', nome);
  }

  await prisma.$disconnect();
})().catch(async (e) => {
  console.error('ERRO:', e.message);
  await prisma.$disconnect();
  process.exit(1);
});
