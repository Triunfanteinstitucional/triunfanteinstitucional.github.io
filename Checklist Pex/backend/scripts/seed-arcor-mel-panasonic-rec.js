const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  // 1) Arcor: adiciona imagem na Bala Recheada de Mel
  const mel = await prisma.produto.findFirst({
    where: { industriaId: 'arcor', canalCodigo: null, nome: 'Bala Recheada de Mel 6X600g' },
  });
  if (mel) {
    await prisma.produto.update({ where: { id: mel.id }, data: { imagemUrl: '/arcor/bala-recheada-mel.jpg' } });
    console.log('Arcor: imagem adicionada em Bala Recheada de Mel 6X600g');
  } else {
    console.log('Arcor: Bala Recheada de Mel 6X600g NÃO ENCONTRADA');
  }

  // 2) Panasonic: marca os 7 existentes como recomendado
  const industriaId = 'panasonic';
  const existentesRecomendado = [
    'Pilha Alcalina Premium AAA (LR03EGR 2B)',
    'Pilha Alcalina Premium AA (LR6EGR 2B)',
    'Pilha Alcalina Power AAA (LR03XAB 2B)',
    'Pilha Alcalina Power AAA (LR03XAB 4B)',
    'Pilha Alcalina Power AA (LR6XAB 2B)',
    'Pilha Comum AAA (R03UAL 4B)',
    'Pilha Comum AA (UM3SHS)',
  ];
  for (const nome of existentesRecomendado) {
    const r = await prisma.produto.updateMany({
      where: { industriaId, canalCodigo: null, nome },
      data: { nivel: 'recomendado' },
    });
    if (r.count === 0) console.log('Panasonic NÃO ENCONTRADO:', nome);
    else console.log('Panasonic recomendado:', nome);
  }

  // 3) Panasonic: cria o item que faltava
  const nomeNovo = 'Pilha Alcalina Power AA (LR6XAB 4B)';
  const jaExiste = await prisma.produto.findFirst({ where: { industriaId, canalCodigo: null, nome: nomeNovo } });
  if (!jaExiste) {
    const maxOrdemRow = await prisma.produto.findFirst({ where: { industriaId }, orderBy: { ordem: 'desc' } });
    const ordem = (maxOrdemRow?.ordem ?? 0) + 1;
    await prisma.produto.create({
      data: {
        industriaId,
        nome: nomeNovo,
        categoria: 'Pilha AA/AAA Power Alcalina',
        imagemUrl: '/panasonic/panasonic-lr6xab-4b.jpg',
        canalCodigo: null,
        nivel: 'recomendado',
        obrigatorio: false,
        ordem,
        ativo: true,
      },
    });
    console.log('Panasonic criado:', nomeNovo);
  } else {
    await prisma.produto.update({ where: { id: jaExiste.id }, data: { nivel: 'recomendado' } });
    console.log('Panasonic já existia, marcado recomendado:', nomeNovo);
  }

  await prisma.$disconnect();
})().catch(async (e) => {
  console.error('ERRO:', e.message);
  await prisma.$disconnect();
  process.exit(1);
});
