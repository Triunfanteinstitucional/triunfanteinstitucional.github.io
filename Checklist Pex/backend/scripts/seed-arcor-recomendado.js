const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const EXISTENTES_RECOMENDADO = [
  'Bala Butter Toffee Chocolate 100g',
  'Bon o Bon Belinho 15g',
  'Bon o Bon Brigadeiro 15g',
  'Choco Biscuit Bob Amend 36X95g',
  'Bala 7 Belo Framboesa 100g',
  'Bala 7 Belo Iogurte 100g',
  'Pirulito 7 Belo Framboesa 120g',
  'Turron Amendoim 4X50X25g',
  'Tab Arcor Leite 80g',
  'Tab Arcor Brigadeiro 80g',
  'Tab Maxi Fondente 70% 80g',
  'Caixa Sortida Arcor 146g',
  'Caixa Sortida Tortuguita 134,5g',
  'Tort Recheado Morango 120g',
  'Tri Recheado Chocolate 120g',
  'Passion Amargo 80g',
  'Tortuguita Wafer Morango 85g',
  'Tri Wafer Limao 105g',
  'Tortuga Leite 15,5g',
  'Arcor Block 38g',
  'Pir BigBig Morango 12X500g',
  'Bala Poosh Tfrutti 100g',
  'Tri Tortini Chocolate 90g',
];

const NOVOS = [
  { nome: 'Bon o Bon Supreme Avelã', categoria: 'Bon o Bon — Bombons' },
  { nome: 'Arcor Block Pistache 38g', categoria: 'Arcor — Block' },
  { nome: 'Choco Biscuit Pistache 36X95g', categoria: 'Bon o Bon — Biscoito' },
];

(async () => {
  const industriaId = 'arcor';

  // 1) marca existentes como recomendado
  let atualizados = 0;
  for (const nome of EXISTENTES_RECOMENDADO) {
    const r = await prisma.produto.updateMany({
      where: { industriaId, canalCodigo: null, nome },
      data: { nivel: 'recomendado' },
    });
    if (r.count === 0) console.log('NÃO ENCONTRADO:', nome);
    else atualizados += r.count;
  }
  console.log('produtos existentes marcados como recomendado:', atualizados);

  // 2) cria os 3 novos, já como recomendado
  const maxOrdemRow = await prisma.produto.findFirst({
    where: { industriaId },
    orderBy: { ordem: 'desc' },
  });
  let ordem = (maxOrdemRow?.ordem ?? 0) + 1;

  for (const { nome, categoria } of NOVOS) {
    const existente = await prisma.produto.findFirst({
      where: { industriaId, canalCodigo: null, nome },
    });
    if (existente) {
      await prisma.produto.update({ where: { id: existente.id }, data: { nivel: 'recomendado' } });
      console.log('já existia, marcado:', nome);
      continue;
    }
    await prisma.produto.create({
      data: {
        industriaId,
        nome,
        categoria,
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
