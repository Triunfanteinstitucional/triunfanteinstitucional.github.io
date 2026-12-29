/**
 * Gerador mínimo de .xlsx para o navegador, sem dependências.
 *
 * Um xlsx é um ZIP de XMLs. As entradas são gravadas SEM compressão (método
 * "store"), o que dispensa deflate e mantém o arquivo válido no Excel.
 */

export type TipoColuna = 'texto' | 'numero' | 'moeda' | 'pct'

export interface Coluna {
  titulo: string
  chave: string
  tipo: TipoColuna
  largura?: number
}

export interface Aba {
  nome: string
  colunas: Coluna[]
  linhas: Record<string, unknown>[]
}

// ── CRC32, exigido pelo cabeçalho do ZIP ────────────────────────────────
const TABELA = (() => {
  const t = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()

function crc32(buf: Uint8Array): number {
  let c = -1
  for (let i = 0; i < buf.length; i++) c = TABELA[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

const utf8 = (s: string) => new TextEncoder().encode(s)

function escreverU16(v: Uint8Array, off: number, n: number) {
  v[off] = n & 0xff
  v[off + 1] = (n >> 8) & 0xff
}
function escreverU32(v: Uint8Array, off: number, n: number) {
  v[off] = n & 0xff
  v[off + 1] = (n >> 8) & 0xff
  v[off + 2] = (n >> 16) & 0xff
  v[off + 3] = (n >>> 24) & 0xff
}

function zipar(arquivos: { nome: string; dados: Uint8Array }[]): Blob {
  const locais: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0

  for (const { nome, dados } of arquivos) {
    const nomeBuf = utf8(nome)
    const crc = crc32(dados)

    const lh = new Uint8Array(30)
    escreverU32(lh, 0, 0x04034b50)
    escreverU16(lh, 4, 20)
    escreverU32(lh, 14, crc)
    escreverU32(lh, 18, dados.length)
    escreverU32(lh, 22, dados.length)
    escreverU16(lh, 26, nomeBuf.length)
    locais.push(lh, nomeBuf, dados)

    const ch = new Uint8Array(46)
    escreverU32(ch, 0, 0x02014b50)
    escreverU16(ch, 4, 20)
    escreverU16(ch, 6, 20)
    escreverU32(ch, 16, crc)
    escreverU32(ch, 20, dados.length)
    escreverU32(ch, 24, dados.length)
    escreverU16(ch, 28, nomeBuf.length)
    escreverU32(ch, 42, offset)
    central.push(ch, nomeBuf)

    offset += lh.length + nomeBuf.length + dados.length
  }

  const tamCentral = central.reduce((a, b) => a + b.length, 0)
  const fim = new Uint8Array(22)
  escreverU32(fim, 0, 0x06054b50)
  escreverU16(fim, 8, arquivos.length)
  escreverU16(fim, 10, arquivos.length)
  escreverU32(fim, 12, tamCentral)
  escreverU32(fim, 16, offset)

  // concatena tudo num único buffer: o tipo Uint8Array<ArrayBufferLike> não é
  // aceito diretamente como BlobPart pelo TS
  const partes = [...locais, ...central, fim]
  const total = partes.reduce((a, p) => a + p.length, 0)
  const saida = new Uint8Array(total)
  let off = 0
  for (const p of partes) {
    saida.set(p, off)
    off += p.length
  }

  return new Blob([saida.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

const esc = (s: unknown) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

function col(n: number): string {
  let s = ''
  n++
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

/// índices dos formatos declarados em styles.xml
const estilo = (t: TipoColuna) => (t === 'moeda' ? 2 : t === 'pct' ? 3 : t === 'numero' ? 4 : 0)

function folha(colunas: Coluna[], linhas: Record<string, unknown>[]) {
  const larguras = colunas
    .map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.largura ?? 18}" customWidth="1"/>`)
    .join('')

  const cabecalho =
    '<row r="1">' +
    colunas
      .map((c, i) => `<c r="${col(i)}1" s="1" t="inlineStr"><is><t>${esc(c.titulo)}</t></is></c>`)
      .join('') +
    '</row>'

  const corpo = linhas
    .map((lin, li) => {
      const r = li + 2
      const celulas = colunas
        .map((c, i) => {
          const v = lin[c.chave]
          const ref = `${col(i)}${r}`
          if (v === null || v === undefined || v === '') return `<c r="${ref}" s="${estilo(c.tipo)}"/>`
          if (c.tipo === 'texto')
            return `<c r="${ref}" s="0" t="inlineStr"><is><t>${esc(v)}</t></is></c>`
          return `<c r="${ref}" s="${estilo(c.tipo)}"><v>${v}</v></c>`
        })
        .join('')
      return `<row r="${r}">${celulas}</row>`
    })
    .join('')

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<cols>${larguras}</cols><sheetData>${cabecalho}${corpo}</sheetData></worksheet>`
  )
}

const STYLES =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="3">' +
  '<numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00"/>' +
  '<numFmt numFmtId="165" formatCode="0.0%"/>' +
  '<numFmt numFmtId="166" formatCode="#,##0.0"/>' +
  '</numFmts>' +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>' +
  '<fills count="3"><fill><patternFill patternType="none"/></fill>' +
  '<fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF1F2937"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="1"><border/></borders>' +
  '<cellStyleXfs count="1"><xf/></cellStyleXfs>' +
  '<cellXfs count="5">' +
  '<xf xfId="0"/>' +
  '<xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"><alignment vertical="center"/></xf>' +
  '<xf xfId="0" numFmtId="164" applyNumberFormat="1"/>' +
  '<xf xfId="0" numFmtId="165" applyNumberFormat="1"/>' +
  '<xf xfId="0" numFmtId="166" applyNumberFormat="1"/>' +
  '</cellXfs></styleSheet>'

export function gerarXlsx(abas: Aba[]): Blob {
  const arquivos: { nome: string; dados: Uint8Array }[] = []
  const b = (s: string) => ({ dados: utf8(s) })

  arquivos.push({
    nome: '[Content_Types].xml',
    ...b(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        abas
          .map(
            (_, i) =>
              `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
          )
          .join('') +
        '</Types>',
    ),
  })

  arquivos.push({
    nome: '_rels/.rels',
    ...b(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>',
    ),
  })

  arquivos.push({
    nome: 'xl/workbook.xml',
    ...b(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        abas.map((a, i) => `<sheet name="${esc(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
        '</sheets></workbook>',
    ),
  })

  arquivos.push({
    nome: 'xl/_rels/workbook.xml.rels',
    ...b(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        abas
          .map(
            (_, i) =>
              `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
          )
          .join('') +
        `<Relationship Id="rId${abas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        '</Relationships>',
    ),
  })

  arquivos.push({ nome: 'xl/styles.xml', ...b(STYLES) })
  abas.forEach((a, i) =>
    arquivos.push({ nome: `xl/worksheets/sheet${i + 1}.xml`, ...b(folha(a.colunas, a.linhas)) }),
  )

  return zipar(arquivos)
}

export function baixarBlob(blob: Blob, nomeArquivo: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nomeArquivo
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
