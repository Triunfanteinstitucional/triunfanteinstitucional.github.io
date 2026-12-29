import { formatarDataBr } from './data'

export type NivelItem = 'prioritario' | 'recomendado' | 'inovacao'
/// `preco` só é usado nos itens marcados SIM (indústrias com pesquisa de preço);
/// quando presente, sai ao lado do nome como "PRODUTO — R$ 9,99".
export type ItemAusente =
  | string
  | { nome: string; nivel?: NivelItem; preco?: number | null }

export interface GrupoAusente {
  titulo: string
  itens: ItemAusente[]
}

export interface DadosPdfOportunidade {
  industria: string
  cliente: string
  filial: string
  canal: string
  colaborador: string
  dataVisita: string // ISO
  totalAusentes: number
  grupos: GrupoAusente[]
  titulo?: string // padrão "Itens a repor"; ex.: "Pontos a corrigir" (Colgate/Condor)
  rotuloContagem?: string // padrão "ausente(s)"
  fotos?: FotoPdf[] // fotos da visita (Marcas Próprias): planograma / material
  perguntas?: RespostaPdf[] // respostas SIM/NÃO da visita (Mondelez): sortimento / planograma / share
}

export interface RespostaPdf {
  pergunta: string
  resposta: boolean | null
  detalhe?: string | null // medidas da calculadora de espaço, uma linha por segmento
}

export interface FotoPdf {
  marca: string
  pergunta: string // "planograma" | "material"
  url: string
}

function rotuloPergunta(p: string) {
  return p === 'planograma' ? 'Planograma correto?' : p === 'material' ? 'Material implementado?' : p
}

/// Carrega uma imagem (mesma origem, ex.: /api/fotos/:id) como dataURL + dimensões, para o jsPDF.
async function carregarImagem(url: string): Promise<{ dataUrl: string; w: number; h: number } | null> {
  try {
    const resp = await fetch(url)
    if (!resp.ok) return null
    const blob = await resp.blob()
    const dataUrl = await new Promise<string>((res, rej) => {
      const fr = new FileReader()
      fr.onload = () => res(fr.result as string)
      fr.onerror = rej
      fr.readAsDataURL(blob)
    })
    const dims = await new Promise<{ w: number; h: number }>((res) => {
      const img = new Image()
      img.onload = () => res({ w: img.naturalWidth, h: img.naturalHeight })
      img.onerror = () => res({ w: 4, h: 3 })
      img.src = dataUrl
    })
    return { dataUrl, ...dims }
  } catch {
    return null
  }
}

function formatarData(iso: string) {
  return formatarDataBr(iso)
}

/// remove emojis/pictogramas (a fonte padrão do jsPDF não os suporta e vira lixo)
function semEmoji(texto: string) {
  return texto
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}️‍]/gu, '')
    .trim()
}

/// Gera e baixa um PDF, visualmente limpo, com os itens ausentes de uma loja — para envio ao vendedor.
export async function gerarPdfOportunidades(d: DadosPdfOportunidade) {
  const { jsPDF } = await import('jspdf') // carrega a lib só ao gerar o PDF
  const rotuloContagem = d.rotuloContagem ?? 'ausente(s)'
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const M = 48 // margem
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  let y = 0

  const AZUL: [number, number, number] = [37, 99, 235]
  const ESCURO: [number, number, number] = [17, 24, 39]
  const CINZA: [number, number, number] = [107, 114, 128]
  const CINZA_CLARO: [number, number, number] = [243, 244, 246]
  const VERMELHO: [number, number, number] = [220, 38, 38]
  const VERDE: [number, number, number] = [16, 185, 129]

  const quebraSePreciso = (espaco: number) => {
    if (y + espaco > H - M) {
      doc.addPage()
      y = M
    }
  }

  // ── Cabeçalho (faixa escura) ───────────────────────────────
  doc.setFillColor(...ESCURO)
  doc.rect(0, 0, W, 76, 'F')
  doc.setFillColor(...AZUL)
  doc.rect(0, 76, W, 4, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(17)
  doc.text(d.industria, M, 38)
  y = 108

  // ── Nome da loja + badge de ausentes ───────────────────────
  doc.setTextColor(...ESCURO)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(d.cliente, M, y)

  const badge = `${d.totalAusentes} ${rotuloContagem}`
  doc.setFontSize(10)
  const bw = doc.getTextWidth(badge) + 22
  doc.setFillColor(...VERMELHO)
  doc.roundedRect(W - M - bw, y - 13, bw, 20, 4, 4, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.text(badge, W - M - bw + 11, y + 1)
  y += 20

  // ── Card com dados da visita ───────────────────────────────
  const cardY = y
  const cardH = 76
  doc.setFillColor(...CINZA_CLARO)
  doc.roundedRect(M, cardY, W - M * 2, cardH, 6, 6, 'F')

  const campos: [string, string][] = [
    ['DATA DA VISITA', formatarData(d.dataVisita)],
    ['FILIAL', d.filial || '—'],
    ['CANAL', d.canal || '—'],
    ['RESPONDIDO POR', d.colaborador?.trim() || '—'],
  ]
  const colW = (W - M * 2) / 2
  campos.forEach(([rotulo, valor], i) => {
    const col = i % 2
    const linha = Math.floor(i / 2)
    const cx = M + 18 + col * colW
    const cy = cardY + 24 + linha * 32
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(...CINZA)
    doc.text(rotulo, cx, cy)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11)
    doc.setTextColor(...ESCURO)
    doc.text(doc.splitTextToSize(valor, colW - 30), cx, cy + 14)
  })
  y = cardY + cardH + 26

  // ── Grupos de itens ausentes ───────────────────────────────
  const AZUL_CLARO: [number, number, number] = [239, 246, 255]
  const SEP: [number, number, number] = [237, 239, 242]
  const gap = 20
  const colLarg = (W - M * 2 - gap) / 2
  const colX = [M, M + colLarg + gap]

  // renderiza uma lista de nomes em 2 colunas
  const renderColunas = (nomes: string[], corMarcador: readonly [number, number, number] = VERMELHO) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    for (let i = 0; i < nomes.length; i += 2) {
      const par = [nomes[i], nomes[i + 1]] as (string | undefined)[]
      const linhasArr = par.map((it) =>
        it ? (doc.splitTextToSize(it, colLarg - 14) as string[]) : null,
      )
      const alturaItem = Math.max(
        16,
        ...linhasArr.map((l) => (l ? l.length * 11 + 5 : 0)),
      )
      quebraSePreciso(alturaItem)
      par.forEach((it, c) => {
        if (!it) return
        const x = colX[c]
        doc.setFillColor(...corMarcador)
        doc.circle(x + 3, y - 3, 1.3, 'F')
        doc.setTextColor(...ESCURO)
        doc.text(linhasArr[c] as string[], x + 12, y)
        doc.setDrawColor(...SEP)
        doc.setLineWidth(0.5)
        doc.line(x + 12, y + alturaItem - 7, x + colLarg - 4, y + alturaItem - 7)
      })
      y += alturaItem
    }
  }

  const NIVEIS: { chave: NivelItem; rotulo: string; cor: [number, number, number] }[] = [
    { chave: 'prioritario', rotulo: 'PRIORITÁRIO', cor: [37, 99, 235] },
    { chave: 'recomendado', rotulo: 'RECOMENDADO', cor: [217, 119, 6] },
    { chave: 'inovacao', rotulo: 'INOVAÇÃO', cor: [124, 58, 237] },
  ]

  // sub-cabeçalho de classificação (nível), com marcador colorido
  const renderNivelLabel = (rotulo: string, cor: [number, number, number]) => {
    quebraSePreciso(20)
    doc.setFillColor(...cor)
    doc.circle(M + 4, y - 3, 2, 'F')
    doc.setTextColor(...cor)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.text(rotulo, M + 11, y)
    y += 13
  }

  // Helvetica não tem emoji: sem isso o 🏆 do trio de ouro sai como caracteres
  // quebrados no lugar do nome do produto.
  const comValor = (it: { nome: string; preco?: number | null }) =>
    it.preco === undefined || it.preco === null
      ? semEmoji(it.nome)
      : `${semEmoji(it.nome)} — ${it.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`

  for (const grupo of d.grupos) {
    // marcador verde nas seções de itens presentes, vermelho nas de ausentes
    const corMarcador = /^SIM/.test(grupo.titulo) ? VERDE : VERMELHO
    const itens = grupo.itens.map((it) =>
      typeof it === 'string'
        ? { nome: semEmoji(it), nivel: undefined as NivelItem | undefined }
        : { ...it, nome: comValor(it) },
    )
    if (itens.length === 0) continue
    quebraSePreciso(64)
    // barra da seção (preenchida, com acento à esquerda)
    const barH = 25
    doc.setFillColor(...AZUL_CLARO)
    doc.roundedRect(M, y, W - M * 2, barH, 4, 4, 'F')
    doc.setFillColor(...AZUL)
    doc.roundedRect(M, y, 4, barH, 2, 2, 'F')
    doc.setTextColor(...ESCURO)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text(semEmoji(grupo.titulo), M + 16, y + 16.5)
    doc.setTextColor(...AZUL)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.text(`${itens.length} ITEM(NS)`, W - M - 12, y + 16, { align: 'right' })
    y += barH + 14

    // se os itens têm classificação, sub-agrupa por nível (Prioritário/Recomendado/Inovação)
    const temNivel = itens.some((it) => it.nivel)
    if (temNivel) {
      for (const n of NIVEIS) {
        const nomes = itens.filter((it) => it.nivel === n.chave).map((it) => it.nome)
        if (!nomes.length) continue
        renderNivelLabel(n.rotulo, n.cor)
        renderColunas(nomes, corMarcador)
        y += 6
      }
      const semNivel = itens.filter((it) => !it.nivel).map((it) => it.nome)
      if (semNivel.length) renderColunas(semNivel, corMarcador)
    } else {
      renderColunas(itens.map((it) => it.nome), corMarcador)
    }
    y += 18
  }

  if (d.grupos.every((g) => g.itens.length === 0)) {
    doc.setTextColor(16, 185, 129)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.text('Todos os itens presentes nesta visita.', M, y)
    y += 24
  }

  // ── Perguntas da visita (Mondelez): sortimento / planograma / share ──
  if (d.perguntas?.length) {
    quebraSePreciso(34)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(...ESCURO)
    doc.text('Perguntas da visita', M, y)
    y += 18
    doc.setFontSize(9.5)
    for (const p of d.perguntas) {
      const resp = p.resposta === null ? '—' : p.resposta ? 'SIM' : 'NÃO'
      const texto = doc.splitTextToSize(semEmoji(p.pergunta), W - 2 * M - 44) as string[]
      const detalhe = p.detalhe
        ? (doc.splitTextToSize(semEmoji(p.detalhe), W - 2 * M - 54) as string[])
        : []
      const alturaItem = Math.max(16, texto.length * 11 + detalhe.length * 10 + 4)
      quebraSePreciso(alturaItem)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...ESCURO)
      doc.text(texto, M, y)
      if (detalhe.length) {
        doc.setFontSize(8.5)
        doc.setTextColor(110, 110, 110)
        doc.text(detalhe, M + 10, y + texto.length * 11)
        doc.setFontSize(9.5)
      }
      if (p.resposta !== null || !detalhe.length) {
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(...(p.resposta ? VERDE : VERMELHO))
        doc.text(resp, W - M, y, { align: 'right' })
      }
      doc.setDrawColor(...SEP)
      doc.setLineWidth(0.5)
      doc.line(M, y + alturaItem - 7, W - M, y + alturaItem - 7)
      y += alturaItem
    }
    y += 12
  }

  // ── Fotos da visita (Marcas Próprias) ──────────────────────
  if (d.fotos?.length) {
    quebraSePreciso(30)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(...ESCURO)
    doc.text('Fotos da visita', M, y)
    y += 18
    const maxW = W - 2 * M
    const maxH = 200
    for (const f of d.fotos) {
      const img = await carregarImagem(f.url)
      quebraSePreciso(26 + (img ? maxH : 12))
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.setTextColor(...ESCURO)
      doc.text(semEmoji(f.marca), M, y)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(...CINZA)
      doc.text(rotuloPergunta(f.pergunta), M + doc.getTextWidth(semEmoji(f.marca)) + 10, y)
      y += 10
      if (img) {
        const ratio = img.w / img.h || 4 / 3
        let w = maxW
        let h = w / ratio
        if (h > maxH) {
          h = maxH
          w = h * ratio
        }
        doc.addImage(img.dataUrl, 'JPEG', M, y, w, h)
        y += h + 16
      } else {
        doc.setTextColor(...CINZA)
        doc.text('(foto indisponível)', M, y + 4)
        y += 16
      }
    }
  }

  // ── Rodapé (paginação) ─────────────────────────────────────
  const totalPag = doc.getNumberOfPages()
  for (let p = 1; p <= totalPag; p++) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...CINZA)
    doc.text(`Gerado pelo Checklist PEX Triunfante`, M, H - 24)
    doc.text(`${p} / ${totalPag}`, W - M, H - 24, { align: 'right' })
  }

  const nomeArq = `${d.industria} - ${d.cliente}`.replace(/[^\w\sÀ-ú.-]/g, '').trim()
  doc.save(`${nomeArq}.pdf`)
}
