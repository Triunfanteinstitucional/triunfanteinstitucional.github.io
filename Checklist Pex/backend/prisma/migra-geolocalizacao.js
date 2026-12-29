// ════════════════════════════════════════════════════════════════════════
// Geolocalização da visita — colunas novas em `submissoes`.
//
// Pedido do time para a BALY: registrar onde o promotor estava ao enviar a
// pesquisa. As colunas são nuláveis e valem para qualquer indústria; hoje só
// o checklist da Baly preenche (ver `COM_GEO` em ChecklistFormView.vue).
//
// `geo_erro` guarda o motivo quando não deu para capturar (permissão negada,
// GPS desligado, timeout). É o que permite distinguir "visita sem coordenada
// porque o celular falhou" de "visita antiga, anterior ao recurso".
//
// Idempotente (ADD COLUMN IF NOT EXISTS) — pode rodar de novo sem estrago.
// ════════════════════════════════════════════════════════════════════════
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(`
    ALTER TABLE submissoes
      ADD COLUMN IF NOT EXISTS latitude         NUMERIC(10,7),
      ADD COLUMN IF NOT EXISTS longitude        NUMERIC(10,7),
      ADD COLUMN IF NOT EXISTS precisao_m       NUMERIC(8,2),
      ADD COLUMN IF NOT EXISTS geo_erro         VARCHAR(200),
      ADD COLUMN IF NOT EXISTS geo_capturado_em TIMESTAMPTZ
  `);

  const cols = await prisma.$queryRawUnsafe(`
    SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
     WHERE table_name = 'submissoes'
       AND column_name IN ('latitude','longitude','precisao_m','geo_erro','geo_capturado_em')
     ORDER BY column_name
  `);
  console.log('✔ colunas de geolocalização em submissoes:');
  for (const c of cols) {
    console.log(`   ${c.column_name.padEnd(18)} ${c.data_type} (nullable: ${c.is_nullable})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
