const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// id (legado) -> nome (padrão atual, gravado pelo submit)
const MAP = {
  super10: 'Supermercados 10+',
  super5a9: 'Supermercado Grande 5 a 9',
  super1a4: 'Supermercado Pequeno 1 a 4',
  pmg: 'Departamento e Variedades M/G',
  atacado: 'Atacado Doceiro',
  farma: 'Farmácia',
  conv: 'Conveniência Postos de Gasolina',
  padaria: 'Padaria',
  trad: 'Trad. Clientes Menores',
};

(async () => {
  let total = 0;
  for (const [id, nome] of Object.entries(MAP)) {
    const r = await prisma.submissoes.updateMany({
      where: { industria: 'mars', canal: id },
      data: { canal: nome },
    });
    if (r.count > 0) console.log(`${id} -> ${nome}: ${r.count}`);
    total += r.count;
  }
  console.log('total normalizado:', total);
  // confere resultado
  const rows = await prisma.submissoes.groupBy({ by: ['canal'], where: { industria: 'mars' }, _count: true });
  console.log('canais Mars agora:');
  rows.sort((a, b) => b._count - a._count).forEach((r) => console.log('   [' + r.canal + '] x' + r._count));
  await prisma.$disconnect();
})().catch(async (e) => { console.error('ERRO:', e.message); await prisma.$disconnect(); process.exit(1); });
