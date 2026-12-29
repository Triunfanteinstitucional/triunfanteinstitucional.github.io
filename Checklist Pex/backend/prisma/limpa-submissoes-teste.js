// Apaga submissões de teste de uma indústria, por id, junto com os itens.
// Uso: node prisma/limpa-submissoes-teste.js <industria> <id> [<id> ...]
//
// Só apaga se o registro conferir com a indústria informada e se o cliente
// começar com "TESTE" — proteção contra apagar visita real por engano.
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const [industria, ...ids] = process.argv.slice(2);
  if (!industria || !ids.length) {
    console.error('uso: node prisma/limpa-submissoes-teste.js <industria> <id> [<id> ...]');
    process.exit(1);
  }

  for (const raw of ids) {
    const id = Number(raw);
    const s = await prisma.submissoes.findUnique({
      where: { id },
      select: { id: true, industria: true, cliente: true },
    });
    if (!s) {
      console.log(`- ${id}: não existe`);
      continue;
    }
    if (s.industria !== industria || !/^TESTE/i.test(s.cliente)) {
      console.log(`- ${id}: IGNORADO (industria=${s.industria}, cliente=${s.cliente})`);
      continue;
    }
    const itens = await prisma.itens_presenca.deleteMany({ where: { submissao_id: id } });
    await prisma.submissoes.delete({ where: { id } });
    console.log(`✔ ${id} apagada (cliente=${s.cliente}, itens=${itens.count})`);
  }

  const resta = await prisma.submissoes.count({ where: { industria } });
  console.log(`submissoes restantes em ${industria}: ${resta}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
