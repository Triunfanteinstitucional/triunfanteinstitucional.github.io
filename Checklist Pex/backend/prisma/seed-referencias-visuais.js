// Imagens de referência (share ideal / mix prioritário / planograma) preservadas dos
// formulários legados — ver C:\Temp\marcas_check para os arquivos originais.
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const REFERENCIAS = [
  // Marcas Próprias — share ideal por categoria (categoria bate com Produto.categoria)
  { industriaId: 'marcas-proprias', categoria: 'Zipoca', imagemUrl: '/mp-share-zipoca.png', texto: 'Share ideal — Emb. 80g: Doce 36% · Emb. 45g: Doce 33% · Emb. 55g: Salgada 32%' },
  { industriaId: 'marcas-proprias', categoria: 'Skive', imagemUrl: '/mp-share-skive.png', texto: 'Share ideal — Emb. 80g: Original 50% · Cebola & Salsa 33% · Churrasco 17% | Emb. 37g: Original 44% · Cebola & Salsa 33% · Churrasco 22%' },
  { industriaId: 'marcas-proprias', categoria: 'Calira', imagemUrl: '/mp-share-calira.png', texto: 'Share ideal — Emb. 70g: Tradicional 50% · Extrafina 50%' },
  { industriaId: 'marcas-proprias', categoria: 'MitBit', imagemUrl: '/mp-share-mitbit.png', texto: 'Share ideal — Emb. 90g: Churrasco 44% · Galeto 33% · Bacon 22% | Emb. 35g: Churrasco 42% · Galeto 33% · Bacon 25%' },

  // Mars Pet — mix prioritário por canal (imagem única por canal, sem recorte por categoria)
  { industriaId: 'mars-pet', canalCodigo: 'superpequeno', imagemUrl: '/mars-pet-prio-superpequeno.jpg', texto: 'Mix Prioritário — Super Pequeno' },
  { industriaId: 'mars-pet', canalCodigo: 'supergrande', imagemUrl: '/mars-pet-prio-supergrande.jpg', texto: 'Mix Prioritário — Super Grande e Hiper' },
  { industriaId: 'mars-pet', canalCodigo: 'cashcarry', imagemUrl: '/mars-pet-prio-cashcarry.jpg', texto: 'Mix Prioritário — Cash & Carry' },
  { industriaId: 'mars-pet', canalCodigo: 'especialistabasico', imagemUrl: '/mars-pet-prio-espbasico.jpg', texto: 'Mix Prioritário — Especialista Básico' },
  { industriaId: 'mars-pet', canalCodigo: 'especialistaka', imagemUrl: '/mars-pet-prio-espka.jpg', texto: 'Mix Prioritário — Especialista Top e KA' },
  { industriaId: 'mars-pet', canalCodigo: 'farmacia', imagemUrl: '/mars-pet-prio-farmacia.jpg', texto: 'Mix Prioritário — Farmácia' },

  // Mars Pet — mix vencedor (recomendado) por canal, às vezes dividido CÃO/GATO.
  // categoria='__vencedor_cao'/'__vencedor_gato'/'__vencedor' são marcadores usados
  // pelo front para casar com a seção "Recomendado" de cada categoria (CÃO x/GATO x).
  { industriaId: 'mars-pet', canalCodigo: 'superpequeno', categoria: '__vencedor_cao', imagemUrl: '/mars-pet-ven-sp-cao.jpg', texto: 'Mix Vencedor — Cão — Super Pequeno' },
  { industriaId: 'mars-pet', canalCodigo: 'superpequeno', categoria: '__vencedor_gato', imagemUrl: '/mars-pet-ven-sp-gato.jpg', texto: 'Mix Vencedor — Gato — Super Pequeno' },
  { industriaId: 'mars-pet', canalCodigo: 'supergrande', categoria: '__vencedor_cao', imagemUrl: '/mars-pet-ven-sg-cao.jpg', texto: 'Mix Vencedor — Cão — Super Grande e Hiper' },
  { industriaId: 'mars-pet', canalCodigo: 'supergrande', categoria: '__vencedor_gato', imagemUrl: '/mars-pet-ven-sg-gato.jpg', texto: 'Mix Vencedor — Gato — Super Grande e Hiper' },
  { industriaId: 'mars-pet', canalCodigo: 'cashcarry', categoria: '__vencedor_cao', imagemUrl: '/mars-pet-ven-cc-cao.jpg', texto: 'Mix Vencedor — Cão — Cash & Carry' },
  { industriaId: 'mars-pet', canalCodigo: 'cashcarry', categoria: '__vencedor_gato', imagemUrl: '/mars-pet-ven-cc-gato.jpg', texto: 'Mix Vencedor — Gato — Cash & Carry' },
  { industriaId: 'mars-pet', canalCodigo: 'especialistaka', categoria: '__vencedor_cao', imagemUrl: '/mars-pet-ven-ek-cao.jpg', texto: 'Mix Vencedor — Cão — Especialista Top e KA' },
  { industriaId: 'mars-pet', canalCodigo: 'especialistaka', categoria: '__vencedor_gato', imagemUrl: '/mars-pet-ven-ek-gato.jpg', texto: 'Mix Vencedor — Gato — Especialista Top e KA' },
  { industriaId: 'mars-pet', canalCodigo: 'especialistabasico', categoria: '__vencedor', imagemUrl: '/mars-pet-ven-eb.jpg', texto: 'Mix Vencedor — Especialista Básico' },

  // Gomes da Costa — mix por canal
  { industriaId: 'gomes', canalCodigo: '1a4', imagemUrl: '/gomes-mix-1a4.png', texto: 'Mix Sardinhas — 1 a 4 CK' },
  { industriaId: 'gomes', canalCodigo: '5a9', imagemUrl: '/gomes-mix-5a9.png', texto: 'Mix Sardinhas — 5 a 9 CK' },
  { industriaId: 'gomes', canalCodigo: 'mais10', imagemUrl: '/gomes-mix-mais10.png', texto: 'Mix Sardinhas — +10 CK' },

  // Kraft — planograma por canal × categoria × nível (obrigatório/recomendado)
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Ketchup', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-1-4-kt_ob.png' },
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Ketchup', nivel: 'recomendado', imagemUrl: '/kraft-planograma-1-4-kt_rec.png' },
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Maionese', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-1-4-ma_ob.png' },
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Maionese', nivel: 'recomendado', imagemUrl: '/kraft-planograma-1-4-ma_rec.png' },
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Atomatados', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-1-4-at_ob.png' },
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Atomatados', nivel: 'recomendado', imagemUrl: '/kraft-planograma-1-4-at_rec.png' },
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Vegetais', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-1-4-vg_ob.png' },
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Vegetais', nivel: 'recomendado', imagemUrl: '/kraft-planograma-1-4-vg_rec.png' },
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Outros', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-1-4-ou_ob.png' },
  { industriaId: 'kraft', canalCodigo: '1-4', categoria: 'Outros', nivel: 'recomendado', imagemUrl: '/kraft-planograma-1-4-ou_rec.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Ketchup', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-5-9-kt_ob.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Ketchup', nivel: 'recomendado', imagemUrl: '/kraft-planograma-5-9-kt_rec.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Maionese', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-5-9-ma_ob.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Maionese', nivel: 'recomendado', imagemUrl: '/kraft-planograma-5-9-ma_rec.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Atomatados', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-5-9-at_ob.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Atomatados', nivel: 'recomendado', imagemUrl: '/kraft-planograma-5-9-at_rec.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Vegetais', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-5-9-vg_ob.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Vegetais', nivel: 'recomendado', imagemUrl: '/kraft-planograma-5-9-vg_rec.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Outros', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-5-9-ou_ob.png' },
  { industriaId: 'kraft', canalCodigo: '5-9', categoria: 'Outros', nivel: 'recomendado', imagemUrl: '/kraft-planograma-5-9-ou_rec.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Ketchup', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-10mais-kt_ob.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Ketchup', nivel: 'recomendado', imagemUrl: '/kraft-planograma-10mais-kt_rec.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Maionese', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-10mais-ma_ob.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Maionese', nivel: 'recomendado', imagemUrl: '/kraft-planograma-10mais-ma_rec.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Atomatados', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-10mais-at_ob.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Atomatados', nivel: 'recomendado', imagemUrl: '/kraft-planograma-10mais-at_rec.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Vegetais', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-10mais-vg_ob.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Vegetais', nivel: 'recomendado', imagemUrl: '/kraft-planograma-10mais-vg_rec.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Outros', nivel: 'obrigatorio', imagemUrl: '/kraft-planograma-10mais-ou_ob.png' },
  { industriaId: 'kraft', canalCodigo: '10+', categoria: 'Outros', nivel: 'recomendado', imagemUrl: '/kraft-planograma-10mais-ou_rec.png' },
];

async function main() {
  const industrias = [...new Set(REFERENCIAS.map((r) => r.industriaId))];
  await prisma.referenciaVisual.deleteMany({ where: { industriaId: { in: industrias } } });
  for (const ref of REFERENCIAS) {
    await prisma.referenciaVisual.create({
      data: {
        industriaId: ref.industriaId,
        categoria: ref.categoria ?? null,
        canalCodigo: ref.canalCodigo ?? null,
        nivel: ref.nivel ?? null,
        imagemUrl: ref.imagemUrl,
        texto: ref.texto ?? null,
      },
    });
  }
  console.log(`✔ ${REFERENCIAS.length} referências visuais inseridas`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
