const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  const industriaId = 'panasonic';

  // 1) move os 2 itens "Pilha Comum D" para categoria "Pilha Comum"
  const moverParaPilhaComum = ['Pilha Comum D (UM1SHS128)', 'Pilha Comum D Bandeja (UM1SH)'];
  for (const nome of moverParaPilhaComum) {
    const r = await prisma.produto.updateMany({
      where: { industriaId, canalCodigo: null, nome },
      data: { categoria: 'Pilha Comum' },
    });
    if (r.count === 0) console.log('NÃO ENCONTRADO:', nome);
    else console.log('movido para Pilha Comum:', nome);
  }

  // 2) renomeia categoria restante "Pilha Comum D / Premium" -> "Pilha Alcalina Premium AA e AAA"
  const r1 = await prisma.produto.updateMany({
    where: { industriaId, categoria: 'Pilha Comum D / Premium' },
    data: { categoria: 'Pilha Alcalina Premium AA e AAA' },
  });
  console.log('renomeados para "Pilha Alcalina Premium AA e AAA":', r1.count);

  // 3) renomeia categoria "Pilha AA/AAA Power Alcalina" -> "Pilha Alcalina Power AA e AAA"
  const r2 = await prisma.produto.updateMany({
    where: { industriaId, categoria: 'Pilha AA/AAA Power Alcalina' },
    data: { categoria: 'Pilha Alcalina Power AA e AAA' },
  });
  console.log('renomeados para "Pilha Alcalina Power AA e AAA":', r2.count);

  // 4) cria os 2 novos itens recomendados
  const maxOrdemRow = await prisma.produto.findFirst({ where: { industriaId }, orderBy: { ordem: 'desc' } });
  let ordem = (maxOrdemRow?.ordem ?? 0) + 1;

  const novos = [
    {
      nome: 'Pilha Alcalina Power AA c/6 (LR6XAB/L6P5192)',
      categoria: 'Pilha Alcalina Power AA e AAA',
      imagemUrl: '/panasonic/panasonic-lr6xab-l6p5192.jpg',
    },
    {
      nome: 'Pilha Alcalina Power Cartelão AAA (LR03-2BT480)',
      categoria: 'Pilha Alcalina Power AA e AAA',
      imagemUrl: '/panasonic/panasonic-lr03-2bt480.jpg',
    },
  ];

  for (const { nome, categoria, imagemUrl } of novos) {
    const existente = await prisma.produto.findFirst({ where: { industriaId, canalCodigo: null, nome } });
    if (existente) {
      await prisma.produto.update({ where: { id: existente.id }, data: { categoria, imagemUrl, nivel: 'recomendado' } });
      console.log('já existia, atualizado:', nome);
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
