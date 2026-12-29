// Seed das 9 indústrias "genéricas" (produto+categoria+canal cabem no modelo Produto),
// extraídas programaticamente dos formulários legados (ver C:\Temp\marcas_check\catalogs)
// via bracket-matching + eval em VM sandbox (extract_categorias.js) — não foi transcrito
// à mão, então reflete o catálogo real de cada indústria.
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const CAT_DIR = 'C:/Temp/marcas_check';

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(CAT_DIR, name), 'utf8'));
}

const CANAL_PADRAO = [
  { codigo: 'Trade', nome: 'Trade', ordem: 1 },
  { codigo: '1 a 4', nome: '1 a 4', ordem: 2 },
  { codigo: '5 a 9', nome: '5 a 9', ordem: 3 },
  { codigo: '10+', nome: '10+', ordem: 4 },
];

const INDUSTRIAS = [
  { id: 'uau', nome: 'UAU Ingleza', emoji: '🧼', corHeader: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%)', canais: CANAL_PADRAO },
  { id: 'ab-mauri', nome: 'AB Mauri', emoji: '🍰', corHeader: 'linear-gradient(135deg, #78350f 0%, #b45309 100%)', canais: CANAL_PADRAO },
  { id: 'hemmer', nome: 'Hemmer', emoji: '🫙', corHeader: 'linear-gradient(135deg, #1f2937 0%, #374151 100%)', canais: CANAL_PADRAO },
  { id: 'leao', nome: 'Leão', emoji: '🦁', corHeader: 'linear-gradient(135deg, #c2410c 0%, #ea580c 100%)', canais: CANAL_PADRAO },
  { id: 'sakura', nome: 'Sakura', emoji: '🌸', corHeader: 'linear-gradient(135deg, #9d174d 0%, #be185d 100%)', canais: CANAL_PADRAO },
  { id: 'arcor', nome: 'Arcor', emoji: '🍬', corHeader: 'linear-gradient(135deg, #003087 0%, #1a56db 100%)', canais: CANAL_PADRAO },
  {
    id: 'gomes', nome: 'Gomes da Costa', emoji: '🐟', corHeader: 'linear-gradient(135deg, #1e3a5f 0%, #2d5490 100%)',
    canais: [
      { codigo: '1a4', nome: '1 a 4 CK', ordem: 1 },
      { codigo: '5a9', nome: '5 a 9 CK', ordem: 2 },
      { codigo: 'mais10', nome: '+10 CK', ordem: 3 },
    ],
  },
  {
    id: 'ype', nome: 'Ypê', emoji: '🧽', corHeader: 'linear-gradient(135deg, #075985 0%, #0369a1 100%)',
    canais: [
      { codigo: 'ck1a4', nome: '1 a 4 Check-outs', ordem: 1 },
      { codigo: 'ck5a9', nome: '5 a 9 Check-outs', ordem: 2 },
    ],
  },
  {
    id: 'kraft', nome: 'KraftHeinz', emoji: '🥫', corHeader: 'linear-gradient(135deg, #1e3a5f 0%, #2d5490 100%)',
    canais: [
      { codigo: '1-4', nome: '1 a 4 Check-outs', ordem: 1 },
      { codigo: '5-9', nome: '5 a 9 Check-outs', ordem: 2 },
      { codigo: '10+', nome: '10+ Check-outs', ordem: 3 },
    ],
  },
  {
    id: 'mars-pet', nome: 'Mars Pet', emoji: '🐾', corHeader: 'linear-gradient(135deg, #c9a000 0%, #f59e0b 100%)',
    canais: [
      { codigo: 'superpequeno', nome: 'Super Pequeno', ordem: 1 },
      { codigo: 'supergrande', nome: 'Super Grande e Hiper', ordem: 2 },
      { codigo: 'cashcarry', nome: 'Cash & Carry', ordem: 3 },
      { codigo: 'especialistabasico', nome: 'Especialista Básico', ordem: 4 },
      { codigo: 'especialistaka', nome: 'Especialista Top e KA', ordem: 5 },
      { codigo: 'farmacia', nome: 'Farmácia', ordem: 6 },
    ],
  },
];

// ── Produtos: flat CATEGORIAS (UAU, AB Mauri, Sakura) — itens[].img já é uma URL literal ──
function produtosDeCategoriasFlat(json) {
  const produtos = [];
  let ordem = 0;
  for (const cat of json) {
    const categoria = cat.titulo || cat.secao || cat.id;
    for (const item of cat.itens) {
      produtos.push({ nome: item.nome, categoria, imagemUrl: item.img || null, ordem: ordem++ });
    }
  }
  return produtos;
}

// ── Hemmer/Leão: sem `img` no JSON — imagem é convenção `/hemmer-{cod}.jpeg` / `/leao-{catId}-{cod}.jpeg` ──
function produtosHemmer(json) {
  const produtos = [];
  let ordem = 0;
  for (const cat of json) {
    for (const item of cat.itens) {
      produtos.push({ nome: item.nome, categoria: cat.titulo, imagemUrl: `/hemmer-${item.cod}.jpeg`, ordem: ordem++ });
    }
  }
  return produtos;
}

function produtosLeao(json) {
  const produtos = [];
  let ordem = 0;
  for (const cat of json) {
    for (const item of cat.itens) {
      produtos.push({ nome: item.nome, categoria: cat.titulo, imagemUrl: `/leao-${cat.id}-${item.cod}.jpeg`, ordem: ordem++ });
    }
  }
  return produtos;
}

// ── Ypê: cada item tem c1 (canal ck1a4) e c2 (canal ck5a9), valor 'obg'|'rec'|'' ──
function produtosYpe(json) {
  const produtos = [];
  let ordem = 0;
  for (const cat of json) {
    for (const item of cat.itens) {
      const nome = item.nome.replace(/^\[[^\]]+\]\s*/, '');
      if (item.c1) produtos.push({ nome, categoria: cat.titulo || cat.secao, imagemUrl: item.img || null, canalCodigo: 'ck1a4', nivel: item.c1 === 'obg' ? 'obrigatorio' : 'recomendado', ordem: ordem++ });
      if (item.c2) produtos.push({ nome, categoria: cat.titulo || cat.secao, imagemUrl: item.img || null, canalCodigo: 'ck5a9', nivel: item.c2 === 'obg' ? 'obrigatorio' : 'recomendado', ordem: ordem++ });
    }
  }
  return produtos;
}

// ── Gomes: PRODUTOS[].canais é a lista de canais em que o item aparece ──
function produtosGomes(catsJson, produtosJson) {
  const catNome = new Map(catsJson.map((c) => [c.id, c.nome]));
  const produtos = [];
  let ordem = 0;
  for (const p of produtosJson) {
    for (const canal of p.canais) {
      produtos.push({ nome: p.nome, categoria: catNome.get(p.cat) || p.cat, canalCodigo: canal, ordem: ordem++ });
    }
  }
  return produtos;
}

// ── Kraft: INDUSTRIAS[0].canais[canalCodigo].categorias[].itens (strings), id sufixo _ob/_rec ──
function produtosKraft(json) {
  const kraft = json[0];
  const produtos = [];
  let ordem = 0;
  for (const [canalCodigo, canalData] of Object.entries(kraft.canais)) {
    const vistos = new Set(); // o form repete algum item entre Obrigatório/Recomendado do mesmo canal
    for (const cat of canalData.categorias) {
      const nivel = cat.id.endsWith('_rec') ? 'recomendado' : 'obrigatorio';
      const categoria = cat.titulo.replace(/\s*—.*$/, '').replace(/^[^\w]+/, '').trim();
      for (const nomeItem of cat.itens) {
        if (vistos.has(nomeItem)) continue;
        vistos.add(nomeItem);
        produtos.push({ nome: nomeItem, categoria, canalCodigo, nivel, ordem: ordem++ });
      }
    }
  }
  return produtos;
}

// ── Mars Pet: transcrito do levantamento (agente leu o form; sem `CATEGORIAS`/`PRODUTOS` JS —
// os itens são HTML literal, então esta lista foi montada a partir do relatório verbatim) ──
function produtosMarsPet() {
  const secoes = {
    superpequeno: {
      prioritario: {
        'CÃO Petiscos': ['Dentastix Adulto 7 Sticks Raças Pequenas', 'Biscrok Adulto 500g'],
        'CÃO Úmidos': ['Pedigree Sachê Raças Pequenas 100g Carne', 'Champ Adulto 85g Carne'],
        'CÃO Secos': ['Pedigree Adulto Carne 900g', 'Pedigree Filhotes Carne ao Leite 900g'],
        'GATO Petiscos': ['Dreamies Adulto 40g Carne'],
        'GATO Úmidos': ['Whiskas Sachê Adulto 85g Carne', 'Kitekat Sachê Adulto 70g Carne'],
        'GATO Secos': ['Whiskas Adulto 500g Carne'],
      },
      vencedor: {
        'CÃO Petiscos': ['Dentastix Adulto 7 Sticks Raças Pequenas 180g', 'Biscrok Filhotes 300g', 'Biscrok Adulto 500g', 'Marrobone Adulto 500g'],
        'CÃO Úmidos': ['Pedigree Sachê Filhote 100g Frango', 'Pedigree Sachê Raças Pequenas 100g Carne', 'Pedigree Sachê Raças Pequenas 100g Cordeiro', 'Pedigree Sachê Adulto 100g Carne', 'Pedigree Sachê Adulto 7+ 100g Carne', 'Champ Filhotes 85g Frango', 'Champ Adulto 85g Carne'],
        'CÃO Secos': ['Pedigree Filhotes 900g', 'Pedigree Raças Pequenas 900g', 'Pedigree Adulto Carne 900g', 'Pedigree Filhotes Carne ao Leite 900g', 'Pedigree Adulto Carne 2,7kg', 'Pedigree Adulto Ao Leite 2,7kg'],
        'GATO Petiscos': ['Whiskas Petiscos Anti Bola de Pelo 40g', 'Dreamies Adulto 40g Carne', 'Dreamies Adulto 40g Frango', 'Dreamies Adulto 80g Carne', 'Dreamies Adulto 150g Carne'],
        'GATO Úmidos': ['Whiskas Sachê Filhotes 85g Carne', 'Whiskas Sachê Castrados 85g Carne', 'Whiskas Sachê Adulto 85g Carne', 'Whiskas Sachê Adulto 85g Cordeiro', 'Whiskas Sachê Adulto 85g Frango', 'Kitekat Sachê Adulto 70g Carne', 'Kitekat Sachê Adulto 70g Frango'],
        'GATO Secos': ['Whiskas Adulto 500g Carne', 'Whiskas Filhotes 900g Carne e Leite', 'Whiskas Gatos Castrados 900g Carne', 'Whiskas Adulto 900g Carne'],
      },
    },
    supergrande: {
      prioritario: {
        'CÃO Petiscos': ['Dentastix Adulto 7 Sticks Raças Pequenas 180g', 'Biscrok Adulto 500g'],
        'CÃO Úmidos': ['Pedigree Sachê Raças Pequenas 100g Carne', 'Champ Adulto 85g Carne'],
        'CÃO Secos': ['Pedigree Raças Pequenas 900g', 'Pedigree Adulto Carne 900g', 'Pedigree Filhotes Carne ao Leite 900g', 'Pedigree Adulto Carne 2,7kg', 'Pedigree Adulto Ao Leite 2,7kg'],
        'GATO Petiscos': ['Dreamies Adulto 40g Carne'],
        'GATO Úmidos': ['Whiskas Sachê Adulto 85g Carne', 'Kitekat Sachê Adulto 70g Carne'],
        'GATO Secos': ['Whiskas Adulto 500g Carne', 'Whiskas Adulto 900g Carne'],
      },
      vencedor: {
        'CÃO Petiscos': ['Dentastix Adulto 7 Sticks Raças Pequenas 180g', 'Biscrok Filhotes 270g', 'Biscrok Adulto 300g', 'Biscrok Adulto 500g', 'Marrobone Adulto 500g'],
        'CÃO Úmidos': ['Cesar Adulto 85g Filé Mignon', 'Cesar Adulto 85g Carne', 'Pedigree Sachê Filhote 100g Frango', 'Pedigree Sachê Raças Pequenas 100g Carne', 'Pedigree Sachê Raças Pequenas 100g Cordeiro', 'Pedigree Sachê Adulto 100g Carne', 'Pedigree Sachê Adulto 7+ 100g Carne', 'Champ Filhotes 85g Frango', 'Champ Adulto 85g Carne'],
        'CÃO Secos': ['Pedigree Filhotes 900g', 'Pedigree Raças Pequenas 900g', 'Pedigree Adulto Carne 900g', 'Pedigree Filhotes Carne ao Leite 900g', 'Pedigree Adulto Carne 2,7kg', 'Pedigree Adulto Ao Leite 2,7kg', 'Pedigree Adulto 10,1kg'],
        'GATO Petiscos': ['Whiskas Petiscos Anti Bola de Pelo 40g', 'Whiskas Petiscos Anti Bola de Pelo 80g', 'Dreamies Adulto 40g Carne', 'Dreamies Adulto 40g Frango', 'Dreamies Adulto 80g Carne', 'Dreamies Adulto 150g Carne'],
        'GATO Úmidos': ['Sheba Adulto 85g Carne ao Molho', 'Sheba Adulto 85g Atum Marinado', 'Whiskas Sachê Filhotes 85g Carne', 'Whiskas Sachê Castrados 85g Carne', 'Whiskas Sachê Adulto 85g Carne', 'Whiskas Sachê Adulto 85g Cordeiro', 'Whiskas Sachê Adulto 85g Frango', 'Whiskas Sachê Adulto 85g Atum', 'Kitekat Sachê Adulto 70g Carne', 'Kitekat Sachê Adulto 70g Frango'],
        'GATO Secos': ['Whiskas Adulto 500g Carne', 'Whiskas Filhotes 900g Carne e Leite', 'Whiskas Gatos Castrados 900g Carne', 'Whiskas Adulto 900g Carne'],
      },
    },
    cashcarry: {
      prioritario: {
        'CÃO Petiscos': ['Dentastix Adulto 7 Sticks Raças Pequenas 180g', 'Biscrok Adulto 500g'],
        'CÃO Úmidos': ['Pedigree Sachê Raças Pequenas 100g Carne', 'Champ Adulto 85g Carne', 'Pedigree Sachê Adulto L12 P10'],
        'CÃO Secos': ['Pedigree Raças Pequenas 900g', 'Pedigree Adulto Carne 2,7kg', 'Pedigree Adulto Ao Leite 2,7kg', 'Pedigree Adulto 10,1kg', 'Champ Adulto 18kg'],
        'GATO Petiscos': ['Dreamies Adulto 40g Carne', 'Dreamies Adulto 80g Carne'],
        'GATO Úmidos': ['Whiskas Sachê Adulto 85g Carne', 'Kitekat Sachê Adulto 70g Carne', 'Whiskas Sachê L12 P10'],
        'GATO Secos': ['Whiskas Adulto 900g Carne', 'Whiskas Adulto 2,7kg Carne'],
      },
      vencedor: {
        'CÃO Petiscos': ['Dentastix Adulto 7 Sticks Raças Pequenas 180g', 'Biscrok Filhotes 300g', 'Biscrok Adulto 500g'],
        'CÃO Úmidos': ['Pedigree Sachê Filhote 100g Frango', 'Pedigree Sachê Raças Pequenas 100g Carne', 'Pedigree Sachê Raças Pequenas 100g Cordeiro', 'Pedigree Sachê Raças Pequenas 100g Frango', 'Champ Filhotes 85g Frango', 'Champ Adulto 85g Carne', 'Pedigree Sachê Adulto L12 P10'],
        'CÃO Secos': ['Pedigree Raças Pequenas 900g', 'Pedigree Adulto Carne 900g', 'Pedigree Adulto Ao Leite 900g', 'Pedigree Adulto Carne 2,7kg', 'Pedigree Adulto Ao Leite 2,7kg', 'Pedigree Adulto 10,1kg', 'Pedigree Adulto Ao Leite 10,1kg', 'Champ Adulto 18kg'],
        'GATO Petiscos': ['Whiskas Petiscos Anti Bola de Pelo 80g', 'Dreamies Adulto 40g Carne', 'Dreamies Adulto 80g Salmão', 'Dreamies Adulto 40g Salmão'],
        'GATO Úmidos': ['Whiskas Sachê Filhotes 85g Carne', 'Whiskas Sachê Castrados 85g Carne', 'Whiskas Sachê Adulto 85g Carne', 'Whiskas Sachê Adulto 85g Frango', 'Kitekat Sachê Adulto 70g Carne', 'Kitekat Sachê Adulto 70g Peixe', 'Whiskas Sachê L12 P10'],
        'GATO Secos': ['Whiskas Filhotes 900g Carne e Leite', 'Whiskas Adulto 900g Carne', 'Whiskas Gatos Castrados 2,7kg Carne', 'Whiskas Adulto 2,7kg Carne'],
      },
    },
    especialistabasico: {
      prioritario: {
        'CÃO Petiscos': ['Dentastix Adulto 7 Sticks Raças Pequenas 180g', 'Biscrok Adulto 150g'],
        'CÃO Úmidos': ['Optimum Sachê Adulto 100g (sabor 1)', 'Optimum Sachê Adulto 100g (sabor 2)', 'Pedigree Sachê Raças Pequenas 100g Carne'],
        'CÃO Secos': ['Pedigree Adulto Carne 2,7kg', 'Pedigree Adulto Ao Leite 2,7kg'],
        'GATO Petiscos': ['Dreamies Adulto 40g Carne'],
        'GATO Úmidos': ['Sheba Adulto 85g', 'Optimum Sachê Adulto 85g (sabor 1)', 'Optimum Sachê Adulto 85g (sabor 2)', 'Whiskas Sachê Adulto 85g Carne'],
        'GATO Secos': ['Whiskas Adulto 900g Carne'],
      },
    },
    especialistaka: {
      prioritario: {
        'CÃO Petiscos': ['Dentastix Adulto 7 Sticks Raças Pequenas 180g', 'Biscrok Adulto 500g'],
        'CÃO Úmidos': ['Optimum Sachê Adulto 100g (sabor 1)', 'Optimum Sachê Adulto 100g (sabor 2)', 'Optimum Sachê Adulto 100g (sabor 3)', 'Pedigree Sachê Raças Pequenas 100g Carne'],
        'CÃO Secos': ['Pedigree Adulto Carne 2,7kg', 'Pedigree Adulto Ao Leite 2,7kg'],
        'GATO Petiscos': ['Dreamies Adulto 40g Carne'],
        'GATO Úmidos': ['Sheba Adulto 85g', 'Optimum Sachê Adulto 85g (sabor 1)', 'Optimum Sachê Adulto 85g (sabor 2)', 'Optimum Sachê Adulto 85g (sabor 3)', 'Optimum Sachê Adulto 85g (sabor 4)', 'Whiskas Sachê Adulto 85g Carne'],
        'GATO Secos': ['Whiskas Adulto 900g Carne'],
      },
      vencedor: {
        'CÃO Petiscos': ['Dentastix Adulto 110g', 'Dentastix Adulto 7 Sticks Raças Pequenas 180g', 'Biscrok Adulto 500g'],
        'CÃO Úmidos': ['Optimum Sachê Filhotes 100g Frango', 'Optimum Sachê Adulto Raças Pequenas 100g Carne', 'Optimum Sachê Adulto 100g', 'Pedigree Sachê Filhote 100g Carne', 'Pedigree Sachê Raças Pequenas 100g Carne'],
        'CÃO Secos': ['Optimum Adultos 1kg', 'Optimum Adultos 20kg', 'Pedigree Adulto Carne 900g', 'Pedigree Filhotes Carne ao Leite 900g', 'Pedigree Adulto Carne 2,7kg', 'Pedigree Adulto Ao Leite 2,7kg', 'Pedigree Adulto 15kg'],
        'GATO Petiscos': ['Whiskas Petiscos Anti Bola de Pelo 40g', 'Dreamies Adulto 40g Carne', 'Dreamies Adulto 40g Frango'],
        'GATO Úmidos': ['Sheba Adulto 85g', 'Optimum Sachê Filhotes 85g Frango', 'Optimum Sachê Adulto 85g', 'Whiskas Sachê Adulto 85g Carne', 'Whiskas Sachê Adulto 85g Frango'],
        'GATO Secos': ['Optimum Gatos Castrados 3kg', 'Optimum Gatos Castrados 10,1kg', 'Whiskas Adulto 500g Carne', 'Whiskas Gatos Castrados 500g Carne', 'Whiskas Adulto 900g Carne', 'Whiskas Gatos Castrados 900g Carne', 'Whiskas Adulto 2,7kg Carne', 'Whiskas Adulto 10,1kg Carne'],
      },
    },
    farmacia: {
      prioritario: {
        'CÃO Petiscos': ['Dentastix Adulto 3 Sticks Raças Pequenas 45g', 'Dentastix Adulto 7 Sticks Raças Pequenas 180g', 'Biscrok Filhotes 150g', 'Biscrok Adulto 150g', 'Biscrok Adulto 500g'],
        'CÃO Úmidos': ['Pedigree Sachê Raças Pequenas 100g Carne', 'Pedigree Lata Adulto 280g Carne', 'Pedigree Lata Adulto 280g Frango'],
        'CÃO Secos': ['Pedigree Raças Pequenas 900g', 'Pedigree Adulto Carne 900g', 'Pedigree Filhotes Carne ao Leite 900g'],
        'GATO Petiscos': ['Whiskas Petiscos Anti Bola de Pelo 40g', 'Dreamies Adulto 40g Carne'],
        'GATO Úmidos': ['Whiskas Sachê Adulto 85g Carne', 'Whiskas Sachê Adulto 85g Frango', 'Whiskas Lata Adulto 290g Carne', 'Whiskas Lata Adulto 290g Frango'],
        'GATO Secos': ['Whiskas Gatos Castrados 500g Carne', 'Whiskas Adulto 900g Carne'],
      },
    },
  };

  const produtos = [];
  let ordem = 0;
  for (const [canalCodigo, tiers] of Object.entries(secoes)) {
    const vistos = new Set(); // "vencedor" costuma repetir itens já presentes no "prioritario"
    for (const [nivelRaw, categorias] of Object.entries(tiers)) {
      const nivel = nivelRaw === 'prioritario' ? 'obrigatorio' : 'recomendado';
      for (const [categoria, itens] of Object.entries(categorias)) {
        for (const nome of itens) {
          if (vistos.has(nome)) continue;
          vistos.add(nome);
          produtos.push({ nome, categoria, canalCodigo, nivel, ordem: ordem++ });
        }
      }
    }
  }
  return produtos;
}

async function upsertIndustria(ind, produtos) {
  await prisma.industria.upsert({
    where: { id: ind.id },
    update: { nome: ind.nome, emoji: ind.emoji, corHeader: ind.corHeader },
    create: { id: ind.id, nome: ind.nome, emoji: ind.emoji, corHeader: ind.corHeader },
  });

  for (const canal of ind.canais) {
    await prisma.canalIndustria.upsert({
      where: { industriaId_codigo: { industriaId: ind.id, codigo: canal.codigo } },
      update: { nome: canal.nome, ordem: canal.ordem },
      create: { industriaId: ind.id, codigo: canal.codigo, nome: canal.nome, ordem: canal.ordem },
    });
  }

  // Remove produtos antigos desta indústria antes de re-inserir (idempotente e simples,
  // já que o catálogo vem inteiro do formulário legado a cada seed).
  await prisma.produto.deleteMany({ where: { industriaId: ind.id } });

  await prisma.produto.createMany({
    data: produtos.map((p) => ({
      industriaId: ind.id,
      nome: p.nome,
      categoria: p.categoria || 'Geral',
      imagemUrl: p.imagemUrl || null,
      canalCodigo: p.canalCodigo || null,
      nivel: p.nivel || 'obrigatorio',
      ordem: p.ordem,
    })),
  });

  console.log(`✔ ${ind.id}: ${produtos.length} produtos, ${ind.canais.length} canais`);
}

async function main() {
  const catalogos = {
    uau: produtosDeCategoriasFlat(readJson('uau.json')),
    'ab-mauri': produtosDeCategoriasFlat(readJson('ab-mauri.json')),
    hemmer: produtosHemmer(readJson('hemmer.json')),
    leao: produtosLeao(readJson('leao.json')),
    sakura: produtosDeCategoriasFlat(readJson('sakura.json')),
    arcor: produtosDeCategoriasFlat(readJson('arcor.json')),
    gomes: produtosGomes(readJson('gomes_cats.json'), readJson('gomes_produtos.json')),
    ype: produtosYpe(readJson('ype.json')),
    kraft: produtosKraft(readJson('kraft.json')),
    'mars-pet': produtosMarsPet(),
  };

  for (const ind of INDUSTRIAS) {
    await upsertIndustria(ind, catalogos[ind.id]);
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
