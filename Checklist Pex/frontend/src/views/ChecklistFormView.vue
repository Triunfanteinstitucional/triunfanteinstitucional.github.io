<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../api/client'
import { obterLocalizacao } from '../utils/geolocalizacao'
import type { IndustriaDetalhe, Produto } from '../types'
import { FILIAIS } from '../constants/filiais'
import { lerPreenchimentoUrl } from '../utils/parametrosUrl'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Button from 'primevue/button'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'

const props = defineProps<{ slug: string }>()
const router = useRouter()
const route = useRoute()
const toast = useToast()

const industria = ref<IndustriaDetalhe | null>(null)
const carregando = ref(true)
const erro = ref(false)
const enviando = ref(false)

/// Filial, vendedor e cliente podem vir prontos na URL
/// (?filial=TSJ&vendedor=Fulano&cliente=Mercado X). O campo que chegar assim
/// não é mostrado no formulário — o promotor abre o link já identificado.
const daUrl = computed(() => lerPreenchimentoUrl(route.query))

const colaborador = ref(daUrl.value.vendedor)
const filial = ref(daUrl.value.filial)
const cliente = ref(daUrl.value.cliente)
const canal = ref('')
/// A data da visita é sempre o dia do preenchimento; não há campo para editar.
const presencas = ref<Record<string, boolean | undefined>>({})
const precos = ref<Record<string, number | null>>({})
// texto exatamente como a pessoa digitou (aceita "," ou "."); precos[nome] é
// sempre o número já interpretado a partir desse texto
const precosTexto = ref<Record<string, string>>({})
const imagemZoom = ref<string | null>(null)

/// "11.90", "11,90" ou "1.234,56" viram o mesmo número: 11,9 / 1234,56. O
/// InputNumber do PrimeVue trava nisso porque em pt-BR só aceita vírgula como
/// decimal (ponto é separador de milhar) — quem digita no teclado numérico do
/// celular usa ponto por hábito e o valor sai 100x maior. Aqui o SEPARADOR QUE
/// APARECE POR ÚLTIMO no texto é sempre o decimal, seja "," ou ".": qualquer
/// separador antes dele é milhar e é descartado.
function parsePreco(bruto: string): number | null {
  const limpo = bruto.replace(/[^\d.,]/g, '')
  if (!limpo) return null
  const ultimo = Math.max(limpo.lastIndexOf(','), limpo.lastIndexOf('.'))
  if (ultimo === -1) {
    const n = Number(limpo)
    return Number.isNaN(n) ? null : n
  }
  const inteiro = limpo.slice(0, ultimo).replace(/[.,]/g, '')
  const centavos = limpo.slice(ultimo + 1).replace(/[.,]/g, '')
  const n = Number(`${inteiro || '0'}.${centavos}`)
  return Number.isNaN(n) ? null : n
}

function onPrecoInput(nome: string, valor: string | undefined) {
  precosTexto.value[nome] = valor ?? ''
  precos.value[nome] = parsePreco(valor ?? '')
}

/// mostra "11,9" como "11,90" ao sair do campo — só cosmético, o valor
/// numérico em precos[nome] já estava certo desde o primeiro dígito
function onPrecoBlur(nome: string) {
  const v = precos.value[nome]
  if (v !== null && v !== undefined) {
    precosTexto.value[nome] = v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
}

// ── Rascunho automático ────────────────────────────────────────────────
// O checklist é longo (a Bombril tem 228 itens) e é preenchido no celular, onde
// o navegador descarta a aba com facilidade. Guardamos o preenchimento no
// próprio aparelho a cada alteração e restauramos ao abrir. Nada vai para o
// servidor antes do envio — é só uma proteção contra perder o trabalho.
const CHAVE_RASCUNHO = `pex:rascunho:${props.slug}`
const VALIDADE_RASCUNHO_MS = 24 * 60 * 60 * 1000 // some sozinho no dia seguinte
const rascunhoRestaurado = ref(false)
/// só liga depois de restaurar, senão o estado vazio inicial apagaria o rascunho
let podeSalvar = false

function salvarRascunho() {
  if (!podeSalvar) return
  try {
    localStorage.setItem(
      CHAVE_RASCUNHO,
      JSON.stringify({
        v: 1,
        em: Date.now(),
        colaborador: colaborador.value,
        filial: filial.value,
        cliente: cliente.value,
        canal: canal.value,
        presencas: presencas.value,
        precos: precos.value,
        marcaResp: marcaResp.value,
        marcaFoto: marcaFoto.value,
      }),
    )
  } catch {
    // sem espaço ou modo privado: seguir sem rascunho é melhor que quebrar a tela
  }
}

function limparRascunho() {
  try {
    localStorage.removeItem(CHAVE_RASCUNHO)
  } catch {
    /* idem */
  }
  rascunhoRestaurado.value = false
}

function restaurarRascunho() {
  try {
    const bruto = localStorage.getItem(CHAVE_RASCUNHO)
    if (!bruto) return
    const d = JSON.parse(bruto)
    if (!d || d.v !== 1) return
    if (Date.now() - (d.em ?? 0) > VALIDADE_RASCUNHO_MS) {
      limparRascunho()
      return
    }
    // o que veio na URL manda: o rascunho não pode sobrescrever a identificação
    colaborador.value = daUrl.value.vendedor || d.colaborador || ''
    filial.value = daUrl.value.filial || d.filial || ''
    cliente.value = daUrl.value.cliente || d.cliente || ''
    canal.value = d.canal ?? ''
    presencas.value = d.presencas ?? {}
    precos.value = d.precos ?? {}
    precosTexto.value = Object.fromEntries(
      Object.entries(precos.value)
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([nome, v]) => [nome, (v as number).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })]),
    )
    marcaResp.value = d.marcaResp ?? {}
    marcaFoto.value = d.marcaFoto ?? {}
    rascunhoRestaurado.value =
      Object.keys(presencas.value).length > 0 || Boolean(cliente.value)
  } catch {
    limparRascunho()
  }
}

function descartarRascunho() {
  limparRascunho()
  colaborador.value = daUrl.value.vendedor
  filial.value = daUrl.value.filial
  cliente.value = daUrl.value.cliente
  canal.value = ''
  presencas.value = {}
  precos.value = {}
  precosTexto.value = {}
  marcaResp.value = {}
  marcaFoto.value = {}
}

/// Indústrias avaliadas contra a grade inteira do catálogo (ver GRADE_COMPLETA
/// no checklist.service): item em branco conta como NÃO no dashboard. Aqui isso
/// vira um contador de pendências — a Bombril não entra porque lá o branco é o
/// modo normal de trabalho (só marca SIM), enquanto na Baly ele é um esquecimento.
const avisaPendentes = computed(() => props.slug === 'baly' || props.slug === 'medix')
const totalItens = computed(() => produtosVisiveis.value.length)
const respondidos = computed(
  () => produtosVisiveis.value.filter((p) => presencas.value[p.nome] !== undefined).length,
)
const pendentes = computed(() => totalItens.value - respondidos.value)

/// Indústrias atendidas só em algumas filiais: o dropdown mostra apenas essas.
/// Ferrero hoje só roda na TCA.
const FILIAIS_POR_INDUSTRIA: Record<string, string[]> = {
  ferrero: ['TCA'],
}
const filiaisDisponiveis = computed(() => FILIAIS_POR_INDUSTRIA[props.slug] ?? FILIAIS)
// filial única já vem marcada — inclusive depois de descartar rascunho ou enviar
watch(
  [filial, filiaisDisponiveis],
  () => {
    if (!filial.value && filiaisDisponiveis.value.length === 1) filial.value = filiaisDisponiveis.value[0]
  },
  { immediate: true },
)

/// Indústrias com pesquisa de preço no checklist: ao marcar SIM, pede o preço do item.
const COM_PRECO = ['kraft', 'bombril', 'colgate', 'baly', 'medix', 'miolo']
const capturaPreco = computed(() => COM_PRECO.includes(props.slug))

/// Bombril: item não preenchido já conta como NÃO, então o botão NÃO é
/// redundante — some, e o SIM vira um marcador que liga e desliga. Metade dos
/// toques para o promotor, que só marca o que a loja tem.
const soSim = computed(() => props.slug === 'bombril')
function alternarSim(nome: string) {
  if (presencas.value[nome] === true) {
    const { [nome]: _removido, ...resto } = presencas.value
    presencas.value = resto
    // preço sem item presente não faz sentido
    const { [nome]: _p, ...precosResto } = precos.value
    precos.value = precosResto
    const { [nome]: _pt, ...precosTextoResto } = precosTexto.value
    precosTexto.value = precosTextoResto
  } else {
    presencas.value = { ...presencas.value, [nome]: true }
  }
}



/// A referência da categoria é grande de propósito quando é planograma/share
/// (Mars Pet, Marcas Próprias), onde o detalhe importa. Já a Bombril usa foto de
/// produto só para reconhecimento da família — cabe bem menor.
const classeReferencia = computed(() =>
  props.slug === 'bombril'
    ? 'w-full max-h-44 object-contain rounded-lg bg-white cursor-zoom-in'
    : 'w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 cursor-zoom-in',
)

/// Colgate: ao fim de cada categoria vem o planograma e a pergunta de execução
/// — mesmo formato da Mondelez (imagem + SIM/NÃO depois dos itens).
/// A resposta reaproveita a mesma estrutura das Marcas Próprias (respostas_marca),
/// com marca = categoria e pergunta = "planograma", então não exige mudança no
/// servidor. `nivel: 'execucao'` é o que marca a referência como de rodapé.
const temExecucao = computed(() => props.slug === 'colgate')
const PERGUNTA_EXECUCAO = 'Planograma está correto?'
function referenciaExecucao(categoria: string) {
  if (!temExecucao.value) return undefined
  return (industria.value?.referenciasVisuais ?? []).find(
    (r) => r.categoria === categoria && r.nivel === 'execucao',
  )
}

/// Colgate: share de gôndola, metas do Manual de Visita. Sai no fim do bloco
/// indicado (escovas e sabonetes têm vários blocos; a pergunta vale para o
/// conjunto e fica no último). Grava como o planograma: marca = categoria,
/// pergunta = "share".
const SHARE_GONDOLA: Record<string, string> = {
  'CREME DENTAL': 'Share de 70% da gôndola de creme dental?',
  'ENXAGUANTE BUCAL': 'Share de 50% da gôndola de enxaguante?',
  'ESCOVA DENTAL · LANÇAMENTOS': 'Share de 45% da gôndola de escovas?',
  'SABONETE LÍQUIDO': 'Share de 35% da gôndola de sabonetes?',
}
function perguntaShare(categoria: string) {
  return props.slug === 'colgate' ? SHARE_GONDOLA[categoria] : undefined
}

/// Marcas Próprias: por marca, além dos produtos, duas perguntas com foto.
const ehMarcasProprias = computed(() => props.slug === 'marcas-proprias')
const PERGUNTAS_MARCA = [
  { id: 'planograma', texto: 'Planograma está correto?' },
  { id: 'material', texto: 'Existe material de merchandising implementado?' },
] as const
const marcaResp = ref<Record<string, boolean>>({}) // chave "categoria::pergunta"
const marcaFoto = ref<Record<string, string>>({}) // chave -> URL da foto
const marcaUploading = ref<Record<string, boolean>>({})
function chaveMarca(categoria: string, pergunta: string) {
  return `${categoria}::${pergunta}`
}
function marcarPergunta(categoria: string, pergunta: string, valor: boolean) {
  const k = chaveMarca(categoria, pergunta)
  marcaResp.value[k] = valor
  if (!valor) delete marcaFoto.value[k] // NÃO não tem foto
}
/// Comprime a foto no próprio navegador (máx. 1600px, JPEG) antes de enviar —
/// economiza dados do celular e evita depender de biblioteca nativa no servidor.
async function comprimirImagem(file: File, max = 1600, quality = 0.8): Promise<Blob> {
  try {
    const dataUrl = await new Promise<string>((res, rej) => {
      const fr = new FileReader()
      fr.onload = () => res(fr.result as string)
      fr.onerror = rej
      fr.readAsDataURL(file)
    })
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = rej
      i.src = dataUrl
    })
    let { width, height } = img
    if (width > max || height > max) {
      const r = Math.min(max / width, max / height)
      width = Math.round(width * r)
      height = Math.round(height * r)
    }
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality))
    return blob ?? file
  } catch {
    return file // se algo falhar, envia o original
  }
}
async function onFoto(categoria: string, pergunta: string, ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const k = chaveMarca(categoria, pergunta)
  marcaUploading.value[k] = true
  try {
    const foto = await comprimirImagem(file)
    const fd = new FormData()
    fd.append('foto', foto, 'foto.jpg')
    fd.append('marca', categoria)
    fd.append('pergunta', pergunta)
    const { data } = await api.post<{ url: string }>(`/industrias/${props.slug}/upload`, fd)
    marcaFoto.value[k] = data.url
  } catch {
    toast.add({ severity: 'error', summary: 'Não foi possível enviar a foto', life: 3000 })
  } finally {
    marcaUploading.value[k] = false
    input.value = ''
  }
}
function removerFoto(categoria: string, pergunta: string) {
  delete marcaFoto.value[chaveMarca(categoria, pergunta)]
}

/// indústrias sem nenhum produto escopado por canal mostram tudo direto;
/// as demais só liberam a lista de produtos depois que um canal é escolhido.
const exigeCanalPrimeiro = computed(
  () => (industria.value?.produtos ?? []).some((p) => p.canalCodigo !== null),
)

const produtosVisiveis = computed<Produto[]>(() => {
  if (!industria.value) return []
  return industria.value.produtos.filter((p) => p.canalCodigo === null || p.canalCodigo === canal.value)
})

const categorias = computed(() => {
  const grupos = new Map<string, Produto[]>()
  for (const produto of produtosVisiveis.value) {
    const lista = grupos.get(produto.categoria) ?? []
    lista.push(produto)
    grupos.set(produto.categoria, lista)
  }
  const lista = [...grupos.entries()].map(([categoria, produtos]) => {
    /// marcador usado pelo Mars Pet: categorias "CÃO X"/"GATO X" casam com a imagem
    /// de mix vencedor da respectiva espécie (ou '__vencedor' quando não há divisão).
    const especie = categoria.startsWith('GATO') ? '__vencedor_gato' : categoria.startsWith('CÃO') ? '__vencedor_cao' : '__vencedor'
    return {
      categoria,
      referencia: (industria.value?.referenciasVisuais ?? []).find(
        (r) =>
          r.categoria === categoria &&
          (r.canalCodigo === null || r.canalCodigo === canal.value) &&
          (r.nivel === null || r.nivel === 'obrigatorio'),
      ),
      referenciaRecomendado: (industria.value?.referenciasVisuais ?? []).find(
        (r) =>
          ((r.categoria === categoria && r.nivel === 'recomendado') ||
            r.categoria === especie ||
            r.categoria === '__vencedor') &&
          r.canalCodigo === canal.value,
      ),
      // 'inovacao' sai em bloco próprio (hoje só a Colgate usa) — antes caía
      // junto dos prioritários e o promotor não distinguia o lançamento
      obrigatorios: produtos.filter(
        (p) => p.nivel !== 'recomendado' && p.nivel !== 'inovacao',
      ),
      recomendados: produtos.filter((p) => p.nivel === 'recomendado'),
      inovacoes: produtos.filter((p) => p.nivel === 'inovacao'),
    }
  })
  /// Marcas Próprias: Skive começa o checklist.
  if (props.slug === 'marcas-proprias') {
    lista.sort((a, b) => (a.categoria === 'Skive' ? -1 : b.categoria === 'Skive' ? 1 : 0))
  }
  /// Bombril, Colgate e Baly: o material é organizado por bloco/marca (Bombril → Kalipto → Limpex →
  /// Limpol → Mon Bijou → … → Sapólio; na Baly, por linha e embalagem), e o catálogo
  /// foi seedado nessa ordem.
  /// A API devolve os produtos em ordem alfabética de categoria, o que espalha
  /// as marcas pelo checklist — o time de campo precisa seguir a gaveta.
  /// Reordena os blocos pelo menor `ordem` de cada categoria, restaurando o folheto.
  if (props.slug === 'bombril' || props.slug === 'colgate' || props.slug === 'baly' || props.slug === 'medix') {
    const menorOrdem = new Map<string, number>()
    for (const p of produtosVisiveis.value) {
      const atual = menorOrdem.get(p.categoria)
      if (atual === undefined || p.ordem < atual) menorOrdem.set(p.categoria, p.ordem)
    }
    lista.sort(
      (a, b) => (menorOrdem.get(a.categoria) ?? 0) - (menorOrdem.get(b.categoria) ?? 0),
    )
  }

  return lista
})

/// referência sem categoria (categoria=null) é associada ao canal inteiro (ex: mix
/// prioritário do Mars Pet, mix da Gomes) — mostrada uma vez, acima das categorias.
const referenciaCanal = computed(() =>
  (industria.value?.referenciasVisuais ?? []).find((r) => r.categoria === null && r.canalCodigo === canal.value),
)

const opcoesCanal = computed(() =>
  (industria.value?.canais ?? []).map((c) => ({ label: c.nome, value: c.codigo })),
)

onMounted(async () => {
  carregando.value = true
  erro.value = false
  try {
    const { data: det } = await api.get<IndustriaDetalhe>(`/industrias/${props.slug}`)
    industria.value = det
  } catch {
    erro.value = true
  } finally {
    carregando.value = false
  }

  // restaura ANTES de ligar o watcher, senão o estado vazio sobrescreveria tudo
  restaurarRascunho()
  podeSalvar = true
  watch(
    [colaborador, filial, cliente, canal, presencas, precos, marcaResp, marcaFoto],
    salvarRascunho,
    { deep: true },
  )
})

function selecionarCanal(codigo: string) {
  canal.value = codigo
  presencas.value = {}
  precos.value = {}
  precosTexto.value = {}
  marcaResp.value = {}
  marcaFoto.value = {}
}

function marcar(nome: string, valor: boolean) {
  presencas.value[nome] = valor
}

function formatarData(d: Date) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

async function enviar() {
  if (!colaborador.value || !filial.value || !cliente.value || !canal.value) {
    toast.add({ severity: 'warn', summary: 'Preencha todos os campos', life: 3000 })
    return
  }

  /// Bombril: item não preenchido conta como NÃO. O promotor marca SIM (e o preço)
  /// só no que a loja tem; o que ele não tocar é ausência, e precisa chegar ao
  /// dashboard como tal — senão o mix fica calculado só sobre o que foi marcado.
  const naoPreenchidoEhNao = props.slug === 'bombril'

  const itens = produtosVisiveis.value
    .filter((p) => naoPreenchidoEhNao || presencas.value[p.nome] !== undefined)
    .map((p) => {
      const presente = presencas.value[p.nome] === true
      return {
        item: p.nome,
        presente,
        // preço só acompanha o SIM: se o promotor digitou e depois marcou NÃO,
        // o valor não pode ir junto e contaminar a média
        preco: presente ? (precos.value[p.nome] ?? undefined) : undefined,
      }
    })

  // Mesmo enviando o catálogo inteiro, exige ao menos uma marcação — senão um
  // formulário intocado viraria uma visita com tudo ausente.
  const algumMarcado = Object.values(presencas.value).some((v) => v !== undefined)
  if (itens.length === 0 || !algumMarcado) {
    toast.add({ severity: 'warn', summary: 'Marque ao menos um item', life: 3000 })
    return
  }

  // Marcas Próprias (foto por marca) e Colgate (execução por categoria) gravam
  // na mesma estrutura: marca = categoria/marca, pergunta = tipo da resposta.
  const respostasMarca =
    ehMarcasProprias.value || temExecucao.value
      ? Object.entries(marcaResp.value).map(([k, resposta]) => {
          const [marca, pergunta] = k.split('::')
          return { marca, pergunta, resposta, fotoUrl: marcaFoto.value[k] }
        })
      : []

  /// só nas Marcas Próprias o SIM exige foto; a execução da Colgate é só SIM/NÃO
  if (ehMarcasProprias.value) {
    const semFoto = respostasMarca.find((r) => r.resposta === true && !r.fotoUrl)
    if (semFoto) {
      toast.add({ severity: 'warn', summary: `Adicione a foto de "${semFoto.marca}"`, life: 3500 })
      return
    }
  }

  enviando.value = true
  try {
    /// A coordenada do promotor no momento do envio comprova em que loja a
    /// visita foi feita. Falha de GPS não trava o envio — vai o motivo no lugar.
    const geo = await obterLocalizacao()
    if (geo.geoErro) {
      toast.add({
        severity: 'warn',
        summary: 'Enviando sem localização',
        detail: geo.geoErro,
        life: 5000,
      })
    }

    await api.post(`/industrias/${props.slug}/submissoes`, {
      colaborador: colaborador.value,
      filial: filial.value,
      cliente: cliente.value,
      canal: canal.value,
      dataVisita: formatarData(new Date()),
      itens,
      ...(respostasMarca.length ? { respostasMarca } : {}),
      ...geo,
    })
    toast.add({ severity: 'success', summary: 'Checklist enviado com sucesso!', life: 3000 })
    presencas.value = {}
    precos.value = {}
    precosTexto.value = {}
    marcaResp.value = {}
    marcaFoto.value = {}
    cliente.value = daUrl.value.cliente
    // enviado com sucesso: o rascunho cumpriu o papel e não pode reaparecer
    limparRascunho()
  } catch {
    toast.add({ severity: 'error', summary: 'Erro ao enviar checklist', life: 3000 })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-gray-100 pb-24">
    <Toast />
    <header class="bg-gray-900 text-white px-4 sm:px-6 py-4 flex items-center justify-between gap-2 sticky top-0 z-10">
      <div class="min-w-0">
        <h1 class="text-lg font-bold truncate">{{ industria?.nome ?? 'Checklist' }}</h1>
        <p class="text-xs opacity-70">Preenchimento de visita</p>
      </div>
      <Button label="Voltar" severity="secondary" text @click="router.push('/')" />
    </header>

    <main class="max-w-2xl mx-auto p-4" v-if="!carregando">
      <div v-if="erro" class="text-center text-red-500 py-20 px-4">
        Não foi possível carregar os dados. Tente novamente mais tarde.
      </div>

      <div v-else-if="exigeCanalPrimeiro && !canal" class="bg-white rounded-2xl shadow-sm p-5 mb-4">
        <h2 class="font-bold text-sm border-b pb-2 mb-3">Selecione o canal</h2>
        <div class="grid grid-cols-2 gap-3">
          <button
            v-for="c in industria?.canais ?? []"
            :key="c.codigo"
            type="button"
            class="bg-white rounded-2xl shadow-sm p-5 text-sm font-bold text-gray-700 hover:bg-gray-50"
            @click="selecionarCanal(c.codigo)"
          >
            {{ c.nome }}
          </button>
        </div>
      </div>

      <template v-else>
      <div
        v-if="rascunhoRestaurado"
        class="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 mb-4 flex items-center justify-between gap-3"
      >
        <span class="text-xs font-semibold text-amber-800">
          ✅ Recuperamos o preenchimento que você já tinha feito nesta loja.
        </span>
        <button
          type="button"
          class="text-xs font-bold text-amber-800 underline shrink-0"
          @click="descartarRascunho"
        >
          Começar do zero
        </button>
      </div>

      <div class="bg-white rounded-2xl shadow-sm p-5 mb-4 flex flex-col gap-3">
        <h2 class="font-bold text-sm border-b pb-2 flex items-center justify-between">
          Identificação
          <button v-if="exigeCanalPrimeiro" type="button" class="text-xs text-blue-600 font-semibold" @click="canal = ''">Trocar canal</button>
        </h2>
        <!-- o que veio pelo link continua visível, mas travado: o promotor
             confere a identificação sem poder alterá-la -->
        <div class="flex flex-col gap-1">
          <label class="text-xs font-semibold text-gray-500">Colaborador</label>
          <InputText v-if="daUrl.vendedor" :model-value="colaborador" disabled />
          <InputText v-else v-model="colaborador" placeholder="Nome do colaborador" />
        </div>
        <div class="flex flex-col gap-1">
          <label class="text-xs font-semibold text-gray-500">Filial</label>
          <!-- vindo da URL vira campo de texto travado: a filial do link pode não
               estar na lista, e num Dropdown desabilitado ela apareceria em branco -->
          <InputText v-if="daUrl.filial" :model-value="filial" disabled />
          <Dropdown v-else v-model="filial" :options="filiaisDisponiveis" placeholder="Selecione a filial" />
        </div>
        <div class="flex flex-col gap-1">
          <label class="text-xs font-semibold text-gray-500">Cliente</label>
          <InputText v-if="daUrl.cliente" :model-value="cliente" disabled />
          <InputText v-else v-model="cliente" placeholder="Nome do cliente / loja" />
        </div>
        <div v-if="!exigeCanalPrimeiro" class="flex flex-col gap-1">
          <label class="text-xs font-semibold text-gray-500">Canal</label>
          <Dropdown
            v-model="canal"
            :options="opcoesCanal"
            optionLabel="label"
            optionValue="value"
            placeholder="Selecione o canal"
          />
        </div>
        <!-- avisa antes de o navegador pedir a permissão, senão o pop-up surge
             do nada no meio do envio e o promotor tende a negar -->
        <p class="text-xs text-gray-500 flex items-start gap-1.5 border-t pt-3">
          <i class="pi pi-map-marker text-blue-600 mt-0.5" />
          <span>
            Ao enviar, o app registra a <strong>localização da loja</strong>. O celular vai pedir
            permissão — toque em <strong>Permitir</strong>. Se o GPS falhar, a pesquisa é enviada
            do mesmo jeito.
          </span>
        </p>
      </div>

      <div v-if="referenciaCanal" class="bg-white rounded-2xl shadow-sm p-5 mb-4">
        <p v-if="referenciaCanal.texto" class="text-sm font-semibold text-gray-700 bg-gray-50 border-l-4 border-gray-800 rounded-lg px-3 py-2 mb-3">{{ referenciaCanal.texto }}</p>
        <img :src="referenciaCanal.imagemUrl" class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 cursor-zoom-in" @click="imagemZoom = referenciaCanal.imagemUrl" />
      </div>

      <div
        v-for="grupo in categorias"
        :key="grupo.categoria"
        class="bg-white rounded-2xl shadow-sm p-5 mb-4"
      >
        <h2 class="font-bold text-sm border-b pb-2 mb-3">{{ grupo.categoria }}</h2>

        <div v-if="grupo.obrigatorios.length && grupo.recomendados.length" class="text-xs font-bold text-blue-700 uppercase tracking-wide mb-1">Prioritário</div>
        <div v-if="grupo.referencia" class="mb-3">
          <p v-if="grupo.referencia.texto" class="text-xs font-semibold text-gray-700 bg-gray-50 border-l-4 border-gray-800 rounded-lg px-3 py-2 mb-2">{{ grupo.referencia.texto }}</p>
          <img :src="grupo.referencia.imagemUrl" :class="classeReferencia" @click="imagemZoom = grupo.referencia.imagemUrl" />
        </div>

        <template v-if="grupo.obrigatorios.length">
          <div v-for="produto in grupo.obrigatorios" :key="produto.id" class="py-2 border-b last:border-none">
            <div class="flex items-center gap-3">
              <img v-if="produto.imagemUrl" :src="produto.imagemUrl"
                class="w-14 h-14 object-contain rounded-md bg-gray-50 shrink-0 cursor-zoom-in"
                @click="imagemZoom = produto.imagemUrl"
                @error="($event.target as HTMLImageElement).style.visibility = 'hidden'" />
              <span class="text-sm flex-1">{{ produto.nome }}</span>
              <div class="flex gap-2 shrink-0">
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  :class="presencas[produto.nome] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'"
                  @click="soSim ? alternarSim(produto.nome) : marcar(produto.nome, true)"
                >
                  {{ soSim ? 'TEM' : 'SIM' }}
                </button>
                <button
                  v-if="!soSim"
                  type="button"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  :class="presencas[produto.nome] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'"
                  @click="marcar(produto.nome, false)"
                >
                  NÃO
                </button>
              </div>
            </div>
            <div v-if="capturaPreco && presencas[produto.nome] === true" class="flex flex-col gap-0.5 mt-2">
              <label class="text-[11px] text-gray-400">Preço</label>
              <InputText :model-value="precosTexto[produto.nome] ?? ''" @update:model-value="v => onPrecoInput(produto.nome, v)" @blur="onPrecoBlur(produto.nome)" inputmode="decimal" placeholder="0,00" size="small" class="w-full" />
            </div>
          </div>
        </template>

        <template v-if="grupo.recomendados.length">
          <div class="text-xs font-bold text-amber-600 uppercase tracking-wide mt-3 mb-1">Recomendado</div>
          <img v-if="grupo.referenciaRecomendado" :src="grupo.referenciaRecomendado.imagemUrl" class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 mb-2 cursor-zoom-in" @click="imagemZoom = grupo.referenciaRecomendado.imagemUrl" />
          <div v-for="produto in grupo.recomendados" :key="produto.id" class="py-2 border-b last:border-none">
            <div class="flex items-center gap-3">
              <img v-if="produto.imagemUrl" :src="produto.imagemUrl"
                class="w-14 h-14 object-contain rounded-md bg-gray-50 shrink-0 cursor-zoom-in"
                @click="imagemZoom = produto.imagemUrl"
                @error="($event.target as HTMLImageElement).style.visibility = 'hidden'" />
              <span class="text-sm flex-1">{{ produto.nome }}</span>
              <div class="flex gap-2 shrink-0">
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  :class="presencas[produto.nome] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'"
                  @click="soSim ? alternarSim(produto.nome) : marcar(produto.nome, true)"
                >
                  {{ soSim ? 'TEM' : 'SIM' }}
                </button>
                <button
                  v-if="!soSim"
                  type="button"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  :class="presencas[produto.nome] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'"
                  @click="marcar(produto.nome, false)"
                >
                  NÃO
                </button>
              </div>
            </div>
            <div v-if="capturaPreco && presencas[produto.nome] === true" class="flex flex-col gap-0.5 mt-2">
              <label class="text-[11px] text-gray-400">Preço</label>
              <InputText :model-value="precosTexto[produto.nome] ?? ''" @update:model-value="v => onPrecoInput(produto.nome, v)" @blur="onPrecoBlur(produto.nome)" inputmode="decimal" placeholder="0,00" size="small" class="w-full" />
            </div>
          </div>
        </template>

        <!-- Inovações da família, em bloco próprio -->
        <template v-if="grupo.inovacoes.length">
          <div class="text-xs font-bold text-fuchsia-600 uppercase tracking-wide mt-3 mb-1">⭐ Inovação</div>
          <div v-for="produto in grupo.inovacoes" :key="produto.id" class="py-2 border-b last:border-none">
            <div class="flex items-center gap-3">
              <img v-if="produto.imagemUrl" :src="produto.imagemUrl"
                class="w-14 h-14 object-contain rounded-md bg-white shrink-0 cursor-zoom-in"
                @click="imagemZoom = produto.imagemUrl"
                @error="($event.target as HTMLImageElement).style.visibility = 'hidden'" />
              <span class="text-sm flex-1">{{ produto.nome }}</span>
              <div class="flex gap-2 shrink-0">
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  :class="presencas[produto.nome] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'"
                  @click="soSim ? alternarSim(produto.nome) : marcar(produto.nome, true)"
                >
                  {{ soSim ? 'TEM' : 'SIM' }}
                </button>
                <button
                  v-if="!soSim"
                  type="button"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  :class="presencas[produto.nome] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'"
                  @click="marcar(produto.nome, false)"
                >
                  NÃO
                </button>
              </div>
            </div>
            <div v-if="capturaPreco && presencas[produto.nome] === true" class="flex flex-col gap-0.5 mt-2">
              <label class="text-[11px] text-gray-400">Preço</label>
              <InputText :model-value="precosTexto[produto.nome] ?? ''" @update:model-value="v => onPrecoInput(produto.nome, v)" @blur="onPrecoBlur(produto.nome)" inputmode="decimal" placeholder="0,00" size="small" class="w-full" />
            </div>
          </div>
        </template>

        <!-- Colgate: planograma + pergunta de execução, depois dos itens -->
        <div v-if="temExecucao && referenciaExecucao(grupo.categoria)" class="mt-4 pt-3 border-t">
          <div class="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
            {{ referenciaExecucao(grupo.categoria)?.texto || 'Planograma' }}
          </div>
          <img
            :src="referenciaExecucao(grupo.categoria)!.imagemUrl"
            class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-white mb-2 cursor-zoom-in"
            @click="imagemZoom = referenciaExecucao(grupo.categoria)!.imagemUrl"
          />
          <div class="flex items-center gap-3 py-2">
            <span class="text-sm flex-1 font-semibold text-gray-700">{{ PERGUNTA_EXECUCAO }}</span>
            <div class="flex gap-2 shrink-0">
              <button
                type="button"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                :class="marcaResp[chaveMarca(grupo.categoria, 'planograma')] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'"
                @click="marcarPergunta(grupo.categoria, 'planograma', true)"
              >
                SIM
              </button>
              <button
                type="button"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                :class="marcaResp[chaveMarca(grupo.categoria, 'planograma')] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'"
                @click="marcarPergunta(grupo.categoria, 'planograma', false)"
              >
                NÃO
              </button>
            </div>
          </div>
        </div>

        <!-- Colgate: share de gôndola -->
        <div v-if="perguntaShare(grupo.categoria)" class="mt-4 pt-3 border-t">
          <div class="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Espaço em gôndola</div>
          <div class="flex items-center gap-3 py-2">
            <span class="text-sm flex-1 font-semibold text-gray-700">{{ perguntaShare(grupo.categoria) }}</span>
            <div class="flex gap-2 shrink-0">
              <button
                type="button"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                :class="marcaResp[chaveMarca(grupo.categoria, 'share')] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'"
                @click="marcarPergunta(grupo.categoria, 'share', true)"
              >
                SIM
              </button>
              <button
                type="button"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                :class="marcaResp[chaveMarca(grupo.categoria, 'share')] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'"
                @click="marcarPergunta(grupo.categoria, 'share', false)"
              >
                NÃO
              </button>
            </div>
          </div>
        </div>

        <!-- Marcas Próprias: perguntas por marca com foto -->
        <div v-if="ehMarcasProprias" class="mt-4 pt-3 border-t">
          <div class="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Avaliação da marca</div>
          <div v-for="p in PERGUNTAS_MARCA" :key="p.id" class="py-2 border-b last:border-none">
            <div class="flex items-center gap-3">
              <span class="text-sm flex-1 font-medium">{{ p.texto }}</span>
              <div class="flex gap-2 shrink-0">
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  :class="marcaResp[chaveMarca(grupo.categoria, p.id)] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'"
                  @click="marcarPergunta(grupo.categoria, p.id, true)"
                >
                  SIM
                </button>
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  :class="marcaResp[chaveMarca(grupo.categoria, p.id)] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'"
                  @click="marcarPergunta(grupo.categoria, p.id, false)"
                >
                  NÃO
                </button>
              </div>
            </div>

            <!-- SIM -> foto obrigatória -->
            <div v-if="marcaResp[chaveMarca(grupo.categoria, p.id)] === true" class="mt-2">
              <div v-if="marcaFoto[chaveMarca(grupo.categoria, p.id)]" class="relative">
                <img
                  :src="marcaFoto[chaveMarca(grupo.categoria, p.id)]"
                  class="w-full max-h-64 object-contain rounded-lg bg-gray-50 cursor-zoom-in"
                  @click="imagemZoom = marcaFoto[chaveMarca(grupo.categoria, p.id)]"
                />
                <button
                  type="button"
                  class="mt-1 text-xs text-blue-600 font-semibold"
                  @click="removerFoto(grupo.categoria, p.id)"
                >
                  Trocar foto
                </button>
              </div>
              <label
                v-else
                class="flex items-center justify-center gap-2 w-full py-3 rounded-lg border-2 border-dashed border-gray-300 text-sm font-semibold text-gray-500 cursor-pointer hover:bg-gray-50"
                :class="marcaUploading[chaveMarca(grupo.categoria, p.id)] ? 'opacity-60 pointer-events-none' : ''"
              >
                <input type="file" accept="image/*" capture="environment" class="hidden" @change="onFoto(grupo.categoria, p.id, $event)" />
                <span>{{ marcaUploading[chaveMarca(grupo.categoria, p.id)] ? 'Enviando foto…' : '📷 Adicionar foto' }}</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- Baly: o mix é medido contra o catálogo inteiro, então item deixado em
           branco vira NÃO no dashboard. O contador mostra o que falta ANTES do
           envio, para ninguém mandar 1 de 77 sem perceber. -->
      <div
        v-if="avisaPendentes"
        class="bg-white rounded-2xl shadow-sm p-4 mb-4 flex items-center justify-between gap-3"
      >
        <div class="min-w-0">
          <p class="text-xs font-bold text-gray-700">
            {{ respondidos }} de {{ totalItens }} itens respondidos
          </p>
          <p v-if="pendentes > 0" class="text-[11px] text-amber-600 font-semibold">
            {{ pendentes }} em branco — serão contados como NÃO
          </p>
          <p v-else class="text-[11px] text-emerald-600 font-semibold">Checklist completo</p>
        </div>
        <div class="w-24 h-2 rounded-full bg-gray-200 overflow-hidden shrink-0">
          <div
            class="h-full rounded-full transition-all"
            :class="pendentes > 0 ? 'bg-amber-500' : 'bg-emerald-500'"
            :style="{ width: `${totalItens ? (respondidos / totalItens) * 100 : 0}%` }"
          />
        </div>
      </div>

      <Button label="Enviar Checklist" class="w-full" :loading="enviando" @click="enviar" />
      </template>
    </main>

    <div v-if="imagemZoom" class="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4" @click="imagemZoom = null">
      <img :src="imagemZoom" class="max-w-full max-h-full object-contain" />
    </div>
  </div>
</template>
