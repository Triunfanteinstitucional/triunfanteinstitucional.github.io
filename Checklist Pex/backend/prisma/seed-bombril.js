// ════════════════════════════════════════════════════════════════════════
// BOMBRIL — Mix Prioritário Canal Indireto (folheto Junho/2026)
//
// Montada igual à Arcor/Sakura: catálogo único e plano, agrupado por categoria.
// Os produtos NÃO são escopados por canal (canalCodigo = null) — o canal é
// apenas um campo do formulário, com a lista padrão das outras indústrias.
// A indústria vive só no banco (Industria + CanalIndustria + Produto) e é
// servida pelas telas genéricas /industrias/bombril/checklist e /dashboard.
//
// O checklist da Bombril também captura preço quando a resposta é SIM (mesmo
// comportamento da KraftHeinz) — ver `capturaPreco` em ChecklistFormView.vue.
//
// Nomes e códigos foram transcritos das imagens do folheto.
// ════════════════════════════════════════════════════════════════════════
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Imagem de FAMÍLIA por categoria, vinda das páginas de marca do site oficial
// (ex.: a foto com toda a linha de esponjas em cima de "ESPONJA DE AÇO").
// Vira ReferenciaVisual, que o checklist genérico já mostra no topo de cada
// categoria. São URLs do CDN da Bombril — nada é hospedado no nosso servidor.
//
// Essa é a razão de não haver foto por SKU: uma imagem da linha inteira ao lado
// do título resolve o reconhecimento na gaveta sem precisar de 228 fotos.
const REFERENCIAS = require('./referencias-bombril.json');

// Foto por SKU, igual à Colgate: servida de /public/bombril/<código>.webp.
// Só entram os códigos com foto conferida (205 de 228), a maioria do banco de
// imagens oficial (bombril.com.br/banco-de-imagens, zips no Google Drive). O SKU sem foto fica sem
// imagem e o promotor se guia pela foto da linha no topo da categoria.
const FOTOS = new Set(require('./fotos-bombril.json'));

const INDUSTRIA = {
  id: 'bombril',
  nome: 'Bombril',
  emoji: '🧽',
  corHeader: 'linear-gradient(135deg, #9f1239 0%, #e30613 100%)',
  canais: [
    { codigo: 'Trade', nome: 'Trade', ordem: 1 },
    { codigo: '1 a 4', nome: '1 a 4', ordem: 2 },
    { codigo: '5 a 9', nome: '5 a 9', ordem: 3 },
    { codigo: '10+', nome: '10+', ordem: 4 },
  ],
};

// O catálogo marca o "trio de ouro" (Bombril + Sapólio + Pinho Bril) na 4a
// coluna de CATALOGO, mas o nome do produto sai limpo: o emoji poluía a lista no
// celular e virava lixo no PDF (a fonte do jsPDF não tem emoji).
function rotular(nome) {
  return nome;
}

// [código, nome, subcategoria (= categoria exibida no checklist), trioOuro?]
const CATALOGO = [
  // ── BOMBRIL ──────────────────────────────────────────────────────────
  ['1163', 'BOMBRIL 1/1200 6 UNIDADES', 'ESPONJA DE AÇO', true],
  ['1112', 'LÃ DE AÇO BOM BRIL MINI 80/60 G', 'ESPONJA DE AÇO'],
  ['40252', '144 CJ PCT ESP BOMBRIL MULTIUSO LV4PG3', 'ESPONJA SINTÉTICA'],
  ['30335', '6 CJ C/10UN ESP BOMBRIL MULTIUSO', 'ESPONJA SINTÉTICA'],
  ['17011', 'ESPONJA BOMBRIL MULTIUSO 1/60', 'ESPONJA SINTÉTICA'],
  ['17023', '40C/3UN ESP BOMBRIL ANTIAD. EMB ECON', 'ESPONJA SINTÉTICA'],
  ['17014', 'ESPONJA BOMBRIL ANTIADERENTE 1/60', 'ESPONJA SINTÉTICA'],

  // ── LUSTRO ───────────────────────────────────────────────────────────
  ['1312', "Q'LUSTRO 40g (6 UNIDADES)", 'ESPONJA DE AÇO'],

  // ── BRILLO ───────────────────────────────────────────────────────────
  ['2216', 'BRILLO 0 1/80 - 25 GR', 'PALHA DE AÇO'],
  ['2217', 'BRILLO 1 1/80 - 25 GR', 'PALHA DE AÇO'],
  ['2218', 'BRILLO 2 1/80 - 25 GR', 'PALHA DE AÇO'],
  ['2221', 'BRILLO INOX 1/40 - 16GR', 'ESPONJA SINTÉTICA'],

  // ── KALIPTO ──────────────────────────────────────────────────────────
  ['8043', 'KALIPTO EUCALIPTO 12/500 ML', 'DESINFETANTE LEITOSO'],
  ['8044', 'KALIPTO LAVANDA 12/500 ML', 'DESINFETANTE LEITOSO'],
  ['8046', 'KALIPTO FLORAL 12/500ML', 'DESINFETANTE LEITOSO'],
  ['8028', 'KALIPTO EUCALIPTO 15/750 ML', 'DESINFETANTE LEITOSO'],
  ['8029', 'KALIPTO HERBAL 15/750 ML', 'DESINFETANTE LEITOSO'],
  ['8030', 'KALIPTO MARINE 15/750 ML', 'DESINFETANTE LEITOSO'],
  ['8031', 'KALIPTO LAVANDA 15/750 ML', 'DESINFETANTE LEITOSO'],
  ['8045', 'KALIPTO FLORAL 15/750ML', 'DESINFETANTE LEITOSO'],
  ['19024', 'KALIPTO FLORAL 6/2 LTS', 'DESINFETANTE LEITOSO'],
  ['19027', 'KALIPTO EUCALIPTO 6/2 LTS', 'DESINFETANTE LEITOSO'],
  ['19028', 'KALIPTO HERBAL 6/2 LTS', 'DESINFETANTE LEITOSO'],
  ['19030', 'KALIPTO MARINE 6/2 LTS', 'DESINFETANTE LEITOSO'],
  ['19031', 'KALIPTO LAVANDA 6/2 LTS', 'DESINFETANTE LEITOSO'],
  ['19029', 'KALIPTO EUCALIPTO 4/5L', 'DESINFETANTE LEITOSO'],
  ['19278', 'KALIPTO LAVANDA 4/5L', 'DESINFETANTE LEITOSO'],
  ['30242', 'KALIPTO CONC LARANJA E MAÇÃ 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['30243', 'KALIPTO CONC HORTELÃ E LIMÃO 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['30245', 'KALIPTO CONC NOITE DO CARIBE 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['30244', 'KALIPTO CONC CITRONELA 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['30247', 'KALIPTO CONC FLORAL E TALCO 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['9300', 'KALIPTO ÓLEO DE PINHO 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['9301', 'KALIPTO ÓLEO DE EUCALIPTO 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['9303', 'KALIPTO ÓLEO DE LAVANDA 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['9304', 'KALIPTO ÓLEO DE CAPIM LIMÃO 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['30248', 'KALIPTO CONC MANGA E CEREJA 12/120ML', 'ÓLEO DESODORIZADOR'],
  ['30249', 'KALIPTO CONC CHÁ BRANCO 12/120ML', 'ÓLEO DESODORIZADOR'],

  // ── LIMPEX ───────────────────────────────────────────────────────────
  ['23004', 'LIMPEX MULTI-USO AZUL 24/5', 'PANO DE LIMPEZA'],
  ['23005', 'LIMPEX MULTI-USO ROSA 24/5', 'PANO DE LIMPEZA'],
  ['23012', 'LIMPEX MULTI-USO ROLO AZUL 12/30', 'PANO DE LIMPEZA'],

  // ── LIMPOL ───────────────────────────────────────────────────────────
  ['5002', 'LIMPOL CRISTAL 24/500 ML', 'DETERGENTE LÍQUIDO'],
  ['5003', 'LIMPOL LIMÃO 24/500 ML', 'DETERGENTE LÍQUIDO'],
  ['5004', 'LIMPOL NEUTRO 24/500 ML', 'DETERGENTE LÍQUIDO'],
  ['5005', 'LIMPOL MAÇÃ 24/500 ML', 'DETERGENTE LÍQUIDO'],
  ['5006', 'LIMPOL COCO 24/500 ML', 'DETERGENTE LÍQUIDO'],
  ['5018', 'LIMPOL LAVANDA 24/500 ML', 'DETERGENTE LÍQUIDO'],
  ['5020', 'LIMPOL JABUTICABA 24/500ML', 'DETERGENTE LÍQUIDO'],
  ['19007', 'LIMPOL CRISTAL 4/5 LITROS', 'DETERGENTE LÍQUIDO'],
  ['19008', 'LIMPOL NEUTRO 4/5 LITROS', 'DETERGENTE LÍQUIDO'],
  ['5017', 'LIMPOL BABY CONCENTRADO 12/300ML', 'DETERGENTE LÍQUIDO'],
  ['5044', 'LIMPOL GEL CRISTAL 12/400G', 'DETERGENTE GEL'],
  ['5045', 'LIMPOL GEL NEUTRO 12/400G', 'DETERGENTE GEL'],
  ['5046', 'LIMPOL GEL LIMÃO E VERBENA 12/400G', 'DETERGENTE GEL'],
  ['5047', 'LIMPOL GEL UVA E ORQUÍDEA 12/400G', 'DETERGENTE GEL'],
  ['5048', 'LIMPOL GEL CEREJA E HIBISCO 12/400G', 'DETERGENTE GEL'],
  ['5041', 'LIMPOL MÁQUINA DE LAVAR PÓ 12/1KG', 'DETERGENTE LAVA-LOUÇAS'],
  ['5242', 'LIMPOL MAQ DE LAVAR ABRILHANTAD 12/100ML', 'DETERGENTE LAVA-LOUÇAS'],
  ['5043', 'LIMPOL MÁQUINA DE LAVAR TABLETE 12/315G', 'DETERGENTE LAVA-LOUÇAS'],
  ['7086', 'LIMPADOR MULTIUSO LIMPOL CLÁSSICO 12/500ML', 'LIMPADOR MULTIUSO'],
  ['7087', 'LIMPADOR MULTIUSO LIMPOL LIMÃO 500ML', 'LIMPADOR MULTIUSO'],
  ['7088', 'LIMPADOR MULTIUSO LIMPOL LAVANDA 500ML', 'LIMPADOR MULTIUSO'],
  ['7089', 'LIMPADOR MULTIUSO LIMPOL FLORAL 500ML', 'LIMPADOR MULTIUSO'],
  ['7208', 'LIMPOL MULTIUSO AZUL E LARANJA 12/500ML', 'LIMPADOR MULTIUSO'],
  ['7213', 'LIMPOL MULTIUSO PRETO 12/500ML', 'LIMPADOR MULTIUSO'],
  ['7171', 'TIRA LIMO LIMPOL SQUEEZE 4/1 CLORO 500ML', 'TIRA LIMO'],
  ['7211', 'LIMPOL TIRA LIMO GATILHO 12/500ML', 'TIRA LIMO'],
  ['7212', 'LIMPOL TIRA LIMO REFIL 12/500ML', 'TIRA LIMO'],
  ['7109', 'LIMPOL LIMP VIDR TRAD SQUEEZE 12/500ML', 'LIMPA VIDROS'],
  ['7110', 'LIMPOL LIMP VIDR TRAD GATILHO 12/500ML', 'LIMPA VIDROS'],
  ['7111', 'LIMPOL LIMP VIDR TRAD REFIL 12/500ML', 'LIMPA VIDROS'],
  ['7209', 'LIMPOL LIMPA VIDROS CRISTAL GAT 12/500ML', 'LIMPA VIDROS'],
  ['7210', 'LIMPOL LIMPA VIDROS CRISTAL SQU 12/500ML', 'LIMPA VIDROS'],
  ['7214', 'LIMPOL L. VIDROS ANTIEMBAÇANTE 12/500ML', 'LIMPA VIDROS'],
  ['7168', 'DESENGORD. LIMPOL COZINHA SQUEEZE 500ML', 'LIMPADOR DESENGORDURANTE'],
  ['7169', 'DESENGORD. LIMPOL COZINHA GATILHO 500ML', 'LIMPADOR DESENGORDURANTE'],
  ['7170', 'DESENGORD. LIMPOL COZINHA REFIL 500ML', 'LIMPADOR DESENGORDURANTE'],
  ['7020', 'LIMPEZA PESADA LIMPOL CLÁSSICO 500ML', 'LIMPEZA PESADA'],
  ['7021', 'LIMPEZA PESADA LIMPOL LIMÃO 500ML', 'LIMPEZA PESADA'],
  ['7022', 'LIMPEZA PESADA LIMPOL FLORAL 500ML', 'LIMPEZA PESADA'],
  ['7023', 'LIMPEZA PESADA LIMPOL LAVANDA 500ML', 'LIMPEZA PESADA'],
  ['7024', 'LIMPEZA PESADA LIMPOL CLORO MAX AT 500ML', 'LIMPEZA PESADA'],
  ['7068', 'LIMPOL LIMP PERFUMADO MAGENTA 12/500ML', 'LIMPADOR PERFUMADO'],
  ['7069', 'LIMPOL LIMP PERFUMADO ROXO 12/500ML', 'LIMPADOR PERFUMADO'],
  ['7070', 'LIMPOL LIMP PERFUMADO VERDE 12/500ML', 'LIMPADOR PERFUMADO'],
  ['7071', 'LIMPOL LIMP PERFUMADO AZUL 12/500ML', 'LIMPADOR PERFUMADO'],
  ['7206', 'LIMPOL LIMP PERFUMADO CRISTAL 12/500ML', 'LIMPADOR PERFUMADO'],
  ['7063', 'LIMPOL LIMP PERFUMADO MAGENTA 12/1L', 'LIMPADOR PERFUMADO'],
  ['7064', 'LIMPOL LIMP PERFUMADO ROXO 12/1L', 'LIMPADOR PERFUMADO'],
  ['7065', 'LIMPOL LIMP PERFUMADO VERDE 12/1L', 'LIMPADOR PERFUMADO'],
  ['7066', 'LIMPOL LIMP PERFUMADO AZUL 12/1L', 'LIMPADOR PERFUMADO'],
  ['7207', 'LIMPOL LIMP PERFUMADO CRISTAL 12/1L', 'LIMPADOR PERFUMADO'],
  ['7072', 'LIMPOL LIMP PERFUMADO MAGENTA 6/2L', 'LIMPADOR PERFUMADO'],
  ['7073', 'LIMPOL LIMP PERFUMADO ROXO 6/2L', 'LIMPADOR PERFUMADO'],
  ['7074', 'LIMPOL LIMP PERFUMADO AZUL 6/2L', 'LIMPADOR PERFUMADO'],
  ['7215', 'LIMPOL LIMP PERFUMADO CRISTAL 6/2L', 'LIMPADOR PERFUMADO'],
  ['7062', 'LIMPADOR PERFUMADO ROXO 4/5L', 'LIMPADOR PERFUMADO'],
  ['7173', 'LIMPADOR C/BRIL LIMPOL CERÂMIC/PORCE 750ML', 'LIMPADOR PISOS'],
  ['7174', 'LIMPADOR C/BRIL LIMPOL LAMINADOS 750ML', 'LIMPADOR PISOS'],
  ['5050', 'LIMPA ALUMÍNIO LIMPOL 12/500ML', 'LIMPEZA DE METAIS'],
  ['5051', 'LIMPA INOX LIMPOL 12/500ML', 'LIMPEZA DE METAIS'],

  // ── MON BIJOU ────────────────────────────────────────────────────────
  ['19246', 'MON BIJOU AMAC REG +PERF CLÁS 24/500ML', 'AMACIANTE REGULAR'],
  ['19247', 'MON BIJOU AMAC REG +PERF PROT 24/500ML', 'AMACIANTE REGULAR'],
  ['19249', 'MON BIJOU AMAC REG +PERF CLÁSSICO 6/1,7L', 'AMACIANTE REGULAR'],
  ['19248', 'MON BIJOU AMAC REG +PERF PROTEÇÃO 6/1,7L', 'AMACIANTE REGULAR'],
  ['19253', 'MON BIJOU AMAC REG +PERF 3EM1 LAV 6/1,7L', 'AMACIANTE REGULAR'],
  ['20362', 'MON BIJOU AMAC REG +PERF CUIDADO 6/1,7L', 'AMACIANTE REGULAR'],
  ['20363', 'MON BIJOU AMAC REG +PERF MACIEZ 6/1,7L', 'AMACIANTE REGULAR'],
  ['20365', 'MON BIJOU AMAC REG +PERF FRESCOR 6/1,7L', 'AMACIANTE REGULAR'],
  ['19250', 'MON BIJOU AMAC REG +PERF CLÁSSICO 4/5L', 'AMACIANTE REGULAR'],
  ['19251', 'MON BIJOU AMAC REG +PROTEÇÃO 4/5L', 'AMACIANTE REGULAR'],
  ['4060', 'MON BIJOU CONCENTRADO CLÁSSICO 12/500ML', 'AMACIANTE CONCENTRADO'],
  ['4069', 'MON BIJOU CONCENTRADO MAGIA 12/500ML', 'AMACIANTE CONCENTRADO'],
  ['4059', 'MON BIJOU CONCENTRADO MISTÉRIO 12/500ML', 'AMACIANTE CONCENTRADO'],
  ['4104', 'MON BIJOU CONCENTRADO CUIDADO 12/500ML', 'AMACIANTE CONCENTRADO'],
  ['4117', 'MON BIJOU CONCENTRADO ROSA 12/500ML', 'AMACIANTE CONCENTRADO'],
  ['4119', 'MON BIJOU CONCENTRADO TURQUESA 12/500ML', 'AMACIANTE CONCENTRADO'],
  ['4077', 'MON BIJOU CONCENTRADO CLÁSSICO 12/1L', 'AMACIANTE CONCENTRADO'],
  ['4078', 'MON BIJOU CONCENTRADO MAGIA 12/1L', 'AMACIANTE CONCENTRADO'],
  ['4100', 'MON BIJOU CONCENTRADO CUIDADO 12/1L', 'AMACIANTE CONCENTRADO'],
  ['4105', 'MON BIJOU CONCENTRADO MISTÉRIO 12/1L', 'AMACIANTE CONCENTRADO'],
  ['4116', 'MON BIJOU CONCENTRADO ROSA 12/1L', 'AMACIANTE CONCENTRADO'],
  ['4118', 'MON BIJOU CONCENTRADO TURQUESA 12/1L', 'AMACIANTE CONCENTRADO'],
  ['4120', 'MON BIJOU CONCENTRADO CLÁSSICO 1,5L', 'AMACIANTE CONCENTRADO'],
  ['4121', 'MON BIJOU CONCENTRADO CUIDADO 1,5L', 'AMACIANTE CONCENTRADO'],
  ['4102', 'MON BIJOU CONCENTRADO MAGIA 1,5L', 'AMACIANTE CONCENTRADO'],
  ['4103', 'MON BIJOU CONC NENÉM 12/1L', 'AMACIANTE ROUPAS DELICADAS'],
  ['4101', 'MON BIJOU CONC NENÉM AZUL 12/1L', 'AMACIANTE ROUPAS DELICADAS'],
  ['4127', 'MON BIJOU LAVA ROUPAS COCO 12/900ML', 'LAVA-ROUPAS'],
  ['4128', 'MON BIJOU LAVA ROUPAS COCO 12/450ML', 'LAVA-ROUPAS'],
  ['2229', 'MON BIJOU LAVA ROUPAS COCO 12/1L', 'LAVA-ROUPAS'],
  ['4044', 'MON BIJOU LAVA ROUPAS COCO 12X500ML', 'LAVA-ROUPAS'],
  ['19002', 'MON BIJOU LAVA ROUPAS EM PÓ COCO 12X500GR', 'LAVA-ROUPAS'],
  ['4089', 'MON BIJOU LAVA ROUPAS HARMONIA 12X500ML', 'LAVA-ROUPAS'],
  ['4125', 'MON BIJOU LAV ROUPAS NENÉM 12/900ML', 'LAVA-ROUPAS DELICADAS'],
  ['4126', 'MON BIJOU LAV ROUPAS NENÉM 12/450ML', 'LAVA-ROUPAS DELICADAS'],
  ['2231', 'MON BIJOU LAV ROUPAS NENÉM 12/1L', 'LAVA-ROUPAS DELICADAS'],
  ['16007', 'MON BIJOU LAVA ROUPAS EM PÓ NENÉM 12/500G', 'LAVA-ROUPAS DELICADAS'],
  ['4123', 'MON BIJOU LAV ROUPAS FINAS E DELICADAS 12/900ML', 'LAVA-ROUPAS DELICADAS'],
  ['4124', 'MON BIJOU LAV ROUPAS FINAS E DELICADAS 12/450ML', 'LAVA-ROUPAS DELICADAS'],
  ['4129', 'MON BIJOU L. ROUPAS ESCURAS E PRETAS 12/900ML', 'LAVA-ROUPAS DELICADAS'],
  ['4052', 'MON BIJOU LAVA ROUPAS ÍNTIMAS 12X/300ML', 'LAVA-ROUPAS DELICADAS'],
  ['4051', 'MON BIJOU LAVA ROUPAS ÍNTIMA NEU 12/300ML', 'LAVA-ROUPAS DELICADAS'],
  ['4107', 'MON BIJOU LAV ROUPAS MULT AZUL 12/900ML', 'LAVA-ROUPAS MULTIAÇÃO'],
  ['4109', 'MON BIJOU LAV ROUPAS MULT VERDE 12/900ML', 'LAVA-ROUPAS MULTIAÇÃO'],
  ['4112', 'MON BIJOU LAV ROUPAS MULT AZUL 9/1,5L', 'LAVA-ROUPAS MULTIAÇÃO'],
  ['4113', 'MON BIJOU LAV ROUPAS MULT VERDE 9/1,5L', 'LAVA-ROUPAS MULTIAÇÃO'],
  ['4115', 'MON BIJOU LAV ROUPAS MULT LAVANDA 9/1,5L', 'LAVA-ROUPAS MULTIAÇÃO'],
  ['4106', 'MON BIJOU LAV ROUPAS MULT AZUL 4/3L', 'LAVA-ROUPAS MULTIAÇÃO'],
  ['4108', 'MON BIJOU LAV ROUPAS MULT VERDE 4/3L', 'LAVA-ROUPAS MULTIAÇÃO'],
  ['4114', 'MON BIJOU LAV ROUPAS MULT LAVANDA 4/3L', 'LAVA-ROUPAS MULTIAÇÃO'],
  ['2228', 'MON BIJOU TIRA MANC PÓ 3 EM 1 24/350G', 'ALVEJANTE SEM CLORO'],
  ['2226', 'MON BIJOU TIRA MANC PÓ 3 EM 1 12/450G', 'ALVEJANTE SEM CLORO'],
  ['2223', 'MON BIJOU TIRA MANC 3 EM 1 12/500ML', 'ALVEJANTE SEM CLORO'],
  ['2224', 'MON BIJOU TIRA MANC 3 EM 1 REF 12/500ML', 'ALVEJANTE SEM CLORO'],
  ['2222', 'MON BIJOU TIRA MANC 3 EM 1 6/1,5L', 'ALVEJANTE SEM CLORO'],
  ['2227', 'MON BIJOU TIRA FERRUGEM 3 EM 1 12/500ML', 'TIRA FERRUGEM'],
  ['2225', 'MON BIJOU TIRA MANC 3 EM 1 12/100ML', 'TIRA MANCHAS'],
  ['4029', 'FACILITA PASS M.BIJOU PURE 12X500ML-GAT', 'FACILITADOR DE PASSAR'],
  ['4030', 'FACILITA PASS M.BIJOU PURE 12X500ML-REF', 'FACILITADOR DE PASSAR'],
  ['4043', 'FACILITA PASS M.BIJOU HARMONI 12X500ML REF', 'FACILITADOR DE PASSAR'],
  ['4056', 'PERFUM DE ROUPAS M BIJOU PUREZA 12X300ML', 'PERFUMADOR DE ROUPAS'],
  ['9013', 'MON BIJOU SACHET PUREZA 12X50GR', 'PERFUMADOR DE ROUPAS'],
  ['9014', 'MON BIJOU SACHET HARMONIA 12X50GR', 'PERFUMADOR DE ROUPAS'],
  ['4082', 'MON BIJOU EVITA MOFO NEUTRO 12/1300GR', 'EVITA MOFO'],
  ['4080', 'MON BIJOU EVITA MOFO PUREZA 12/130GR', 'EVITA MOFO'],
  ['4081', 'MON BIJOU EVITA MOFO HARMON 12/130GR', 'EVITA MOFO'],
  ['4090', 'LIMPA MÁQUINAS MON BIJOU 3/24/90G', 'LIMPA MÁQUINAS'],

  // ── PINHO BRIL ───────────────────────────────────────────────────────
  ['8006', 'PINHO BRIL EUCALIPTO 12/500 ML', 'DESINFETANTE TRANSLÚCIDO', true],
  ['8025', 'PINHO BRIL BRISA DO MAR 12/500 ML', 'DESINFETANTE TRANSLÚCIDO', true],
  ['8002', 'PINHO BRIL SILVESTRE PLUS 12/500 ML PET', 'DESINFETANTE TRANSLÚCIDO', true],
  ['8016', 'PINHO BRIL CAMPOS DE LAVANDA 12/500 ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['8023', 'PINHO BRIL FLORAL 12/500 ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['8012', 'PINHO BRIL CAMPOS DE LAVANDA 12/1000 ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['8017', 'PINHO BRIL FLORES DE LIMÃO 12/1000 ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['8018', 'PINHO BRIL BRISA DO MAR 12/1000 ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['8004', 'PINHO BRIL SILVESTRE PLUS 12/1000 ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['8005', 'PINHO BRIL CAMPOS DE LAVANDA 6/1750ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['8019', 'PINHO BRIL BRISA DO MAR 6/1750ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['19326', 'PINHO BRIL SILVESTRE PLUS 4/5L', 'DESINFETANTE TRANSLÚCIDO'],
  ['8058', 'PINHO BRIL POWER CLÁSSICO 12/1000ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['8059', 'PINHO BRIL POWER LAVANDA 12/1000ML', 'DESINFETANTE TRANSLÚCIDO'],
  ['6013', 'PINHOBRIL ACCEPT BICOLOR CLORADO 12/500ML', 'LIMPADOR SANITÁRIO'],
  ['6032', 'PINHO BRIL ACCEPT BICOLOR POWER 12/500ML', 'LIMPADOR SANITÁRIO'],
  ['6012', 'PINHOBRIL ACCEPT BICOLOR LARANJA 12/500ML', 'LIMPADOR SANITÁRIO'],
  ['6010', 'PINHOBRIL ACCEPT BICOLOR LILLY 12/500ML', 'LIMPADOR SANITÁRIO'],

  // ── POLIBRIL ─────────────────────────────────────────────────────────
  ['16400', 'POLIBRIL METAIS BRANCOS 12X200ML', 'LIMPADOR DE METAIS'],
  ['16401', 'POLIBRIL METAIS E CROMADOS 12X200ML', 'LIMPADOR DE METAIS'],

  // ── PRÁ-LIXO ─────────────────────────────────────────────────────────
  ['16856', 'PRA LIXO ROLO 30 LITROS 10/30 UN', 'SACO DE LIXO'],
  ['16855', 'PRA LIXO ROLO 15 LITROS 10/60 UN', 'SACO DE LIXO'],
  ['16853', 'PRA LIXO ROLO 100 LITROS 10/15', 'SACO DE LIXO'],
  ['16854', 'PRA LIXO ROLO P/ BANHEIRO 25/50 UN', 'SACO DE LIXO'],
  ['16857', 'PRA LIXO ROLO 50 LITROS 10/30 UN', 'SACO DE LIXO'],

  // ── BRILHO ───────────────────────────────────────────────────────────
  ['7551', 'CERA LIQ P SAPATO GBRILHO PRET 2/12/60ML', 'CERA P/SAPATO'],
  ['7553', 'CERA LIQ P SAPATO GBRILHO MARROM 2/12/60ML', 'CERA P/SAPATO'],
  ['7560', 'LUSTRA MÓVEIS GBRILHO LAVANDA 12/200ML', 'LUSTRA-MÓVEIS'],
  ['7569', 'LUSTRA MÓVEIS GBRILHO JASMIM 12/200ML', 'LUSTRA-MÓVEIS'],
  ['7571', 'L. MÓVEIS GBRILHO AEROSSOL LAV 12/300ML', 'LUSTRA-MÓVEIS'],
  ['7572', 'L. MÓVEIS GBRILHO AEROSSOL JASM 12/300ML', 'LUSTRA-MÓVEIS'],

  // ── FORÇA AZUL ───────────────────────────────────────────────────────
  ['16501', 'DESENTUPIDOR PÓ FORÇA AZUL 12X300GR', 'DESENTUPIDOR'],
  ['16500', 'DESENTUPIDOR LÍQUIDO FORÇA AZUL 12X1L', 'DESENTUPIDOR'],
  ['16502', 'LIMPA FORNO PASTA FORÇA AZUL 12X230GR', 'LIMPA FORNO'],
  ['16503', 'LIMPA FORNO SPRAY FORÇA AZUL 12X400ML', 'LIMPA FORNO'],

  // ── REMO BRIL ────────────────────────────────────────────────────────
  ['9804', 'REMOBRIL REMOVEDOR MULT TRAD 12/500ML', 'REMOVEDOR'],
  ['9805', 'REMOBRIL REMOVEDOR MULT LAVANDA 12/500ML', 'REMOVEDOR'],
  ['9806', 'REMOBRIL REMOVEDOR MULT LIMÃO 12/500ML', 'REMOVEDOR'],
  ['9807', 'REMOBRIL REMOVEDOR MULT TRAD 12/1L', 'REMOVEDOR'],

  // ── SAPÓLIO RADIUM ───────────────────────────────────────────────────
  ['14626', 'SAPÓLIO RADIUM LIMPA INOX 12/250ML', 'SAPONÁCEO LIMP. DE METAIS'],
  ['14627', 'SAPÓLIO RADIUM LIMPA ALUMÍNIO 12/250ML', 'SAPONÁCEO LIMP. DE METAIS'],
  ['14615', 'SAPÓLIO RADIUM CREMOSO CLÁSSICO 12/250G', 'SAPONÁCEO CREMOSO', true],
  ['14622', 'SAPÓLIO RADIUM CREMOSO CLÁSSICO 12/450ML', 'SAPONÁCEO CREMOSO', true],
  ['14616', 'SAPÓLIO RADIUM CREMOSO LIMÃO 12/250ML', 'SAPONÁCEO CREMOSO'],
  ['14623', 'SAPÓLIO RADIUM CREMOSO LIMÃO 12/450ML', 'SAPONÁCEO CREMOSO'],
  ['14618', 'SAPÓLIO RADIUM CREMOSO CLORO 12/250ML', 'SAPONÁCEO CREMOSO'],
  ['14624', 'SAPÓLIO RADIUM CREMOSO CLORO 12/450ML', 'SAPONÁCEO CREMOSO'],
  ['14633', 'SAPÓLIO RADIUM CREMOSO LARANJA 12/250ML', 'SAPONÁCEO CREMOSO'],
  ['14634', 'SAPÓLIO RADIUM CREMOSO LARANJA 12/450ML', 'SAPONÁCEO CREMOSO'],
  ['14617', 'SAPÓLIO RADIUM CREMOSO LAVANDA 12/250ML', 'SAPONÁCEO CREMOSO'],
  ['14648', 'SAPÓLIO RADIUM CREMOSO LAVANDA 12/450ML', 'SAPONÁCEO CREMOSO'],
  ['14043', 'SAPÓLIO RADIUM ESP ATIVA 12/300ML', 'ESPUMA ATIVA'],
  ['14045', 'SAPÓLIO RADIUM ESPUMA CLASS 12/300ML', 'ESPUMA ATIVA'],
  ['14042', 'SAPÓLIO RADIUM ESP ATIVA LIMÃO 12/300ML', 'ESPUMA ATIVA'],
  ['14053', 'SAPÓLIO RADIUM ESP ATIVA FLORAL 12/300ML', 'ESPUMA ATIVA'],
  ['14033', 'SAPÓLIO RADIUM PÓ CLÁSSICO 12X300GR', 'SAPONÁCEO PÓ'],
  ['14017', 'SAPÓLIO RADIUM PÓ LIMÃO 12/300GR', 'SAPONÁCEO PÓ'],
  ['14031', 'SAPÓLIO RADIUM PÓ LAVANDA 12X300GR', 'SAPONÁCEO PÓ'],
  ['14016', 'SAPÓLIO RADIUM PÓ CLORO 12/300GR', 'SAPONÁCEO PÓ'],
  ['14471', 'SAPÓLIO RADIUM PEDRA CLÁSSICO 24/200GR', 'SAPONÁCEO BARRA'],
];

/** Catálogo plano: uma linha por SKU, sem escopo de canal (igual Arcor/Sakura). */
function montarProdutos() {
  let ordem = 0;
  return CATALOGO.map(([cod, nome, categoria, trioOuro]) => ({
    nome: `${rotular(nome)} (${cod})`,
    categoria,
    imagemUrl: FOTOS.has(cod) ? `/bombril/${cod}.webp` : null,
    canalCodigo: null,
    nivel: 'obrigatorio',
    ordem: ordem++,
  }));
}

/**
 * Uma ReferenciaVisual por categoria. `canalCodigo` e `nivel` ficam nulos para
 * a imagem valer em qualquer canal, que é como o ChecklistFormView casa a
 * referência com o bloco da categoria.
 */
function montarReferencias() {
  return Object.entries(REFERENCIAS).map(([categoria, imagemUrl], i) => ({
    categoria,
    canalCodigo: null,
    nivel: null,
    imagemUrl,
    texto: null,
    ordem: i,
  }));
}

async function main() {
  const ind = INDUSTRIA;

  await prisma.industria.upsert({
    where: { id: ind.id },
    update: { nome: ind.nome, emoji: ind.emoji, corHeader: ind.corHeader, ativo: true },
    create: { id: ind.id, nome: ind.nome, emoji: ind.emoji, corHeader: ind.corHeader },
  });

  for (const canal of ind.canais) {
    await prisma.canalIndustria.upsert({
      where: { industriaId_codigo: { industriaId: ind.id, codigo: canal.codigo } },
      update: { nome: canal.nome, ordem: canal.ordem },
      create: { industriaId: ind.id, codigo: canal.codigo, nome: canal.nome, ordem: canal.ordem },
    });
  }

  // Idempotente: o catálogo vem inteiro daqui a cada execução.
  await prisma.produto.deleteMany({ where: { industriaId: ind.id } });

  const produtos = montarProdutos();
  await prisma.produto.createMany({
    data: produtos.map((p) => ({
      industriaId: ind.id,
      nome: p.nome,
      categoria: p.categoria,
      imagemUrl: p.imagemUrl,
      canalCodigo: p.canalCodigo,
      nivel: p.nivel,
      obrigatorio: p.nivel === 'obrigatorio',
      ordem: p.ordem,
    })),
  });

  // Uma referência visual por categoria: a foto da linha, mostrada no topo do
  // bloco da categoria pelo checklist genérico.
  await prisma.referenciaVisual.deleteMany({ where: { industriaId: ind.id } });
  const referencias = montarReferencias();
  if (referencias.length) {
    await prisma.referenciaVisual.createMany({
      data: referencias.map((r) => ({ industriaId: ind.id, ...r })),
    });
  }

  console.log(
    `✔ ${ind.id}: ${produtos.length} produtos, ${ind.canais.length} canais, ${referencias.length} imagens de família`,
  );
}

// Exportado para o servidor de preview local (mock-api-bombril.js), que monta o
// mesmo payload sem precisar de banco. Fonte única do catálogo.
module.exports = { INDUSTRIA, CATALOGO, montarProdutos, montarReferencias };

if (require.main === module) {
  main()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
