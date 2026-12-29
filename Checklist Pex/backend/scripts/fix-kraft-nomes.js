const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  // 2716 (canal 5-9): Ketchup Trad. Heinz 320g -> Hemmer (é Hemmer, não Heinz)
  const a = await prisma.produto.update({
    where: { id: 2716 },
    data: { nome: 'Ketchup Trad. Hemmer 320g' },
  });
  console.log('corrigido:', a.id, '->', a.nome);

  // 2744 (canal 5-9): Pepinos Rodelas Agri. Hemmer 400g -> 440g
  const b = await prisma.produto.update({
    where: { id: 2744 },
    data: { nome: 'Pepinos Rodelas Agri. Hemmer 440g' },
  });
  console.log('corrigido:', b.id, '->', b.nome);

  await prisma.$disconnect();
})().catch(async (e) => {
  console.error('ERRO:', e.message);
  await prisma.$disconnect();
  process.exit(1);
});
