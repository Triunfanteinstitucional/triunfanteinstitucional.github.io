<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import api from '../api/client'
import type { DashboardData, IndustriaDetalhe } from '../types'
import { FILIAIS } from '../constants/filiais'
import Button from 'primevue/button'
import ProgressBar from 'primevue/progressbar'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Accordion from 'primevue/accordion'
import AccordionTab from 'primevue/accordiontab'
import Tag from 'primevue/tag'
import Calendar from 'primevue/calendar'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import ChecklistsPorDia from '../components/ChecklistsPorDia.vue'
import LocalizacaoVisitas from '../components/LocalizacaoVisitas.vue'
import { gerarPdfOportunidades } from '../utils/gerarPdfOportunidades'
import { formatarDataBr } from '../utils/data'
import { gerarPlanilhaBombril, type SubmissaoBruta } from '../utils/planilhaBombril'
import type { OportunidadeLoja } from '../types'

function baixarPdf(op: OportunidadeLoja) {
  const visita = dashboard.value?.fotosPorVisita?.find(
    (v) => v.cliente === op.cliente && v.dataVisita === op.dataVisita,
  )
  const fotos = visita?.fotos.map((f) => ({ marca: f.marca, pergunta: f.pergunta, url: f.fotoUrl }))
  gerarPdfOportunidades({
    industria: industria.value?.nome ?? props.slug,
    cliente: op.cliente,
    filial: op.filial,
    canal: op.canal,
    colaborador: op.colaborador ?? '',
    dataVisita: op.dataVisita,
    totalAusentes: op.totalAusentes,
    grupos: [
      ...op.porCategoria.map((c) => ({ titulo: `NÃO · ${c.categoria}`, itens: c.itens })),
      // Indústrias com pesquisa de preço levam também os itens marcados SIM,
      // com o valor ao lado — é o que fecha o PDF como resultado da visita.
      ...(temPreco.value
        ? (op.presentesPorCategoria ?? []).map((c) => ({
            titulo: `SIM · ${c.categoria}`,
            itens: c.itens,
          }))
        : []),
    ],
    ...(fotos?.length ? { fotos } : {}),
  })
}

const moeda = (v: number | null | undefined) =>
  v === null || v === undefined
    ? '—'
    : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/// Só mostra o bloco de valores quando a indústria realmente capturou preço.
const temPreco = computed(() => (dashboard.value?.kpis?.itensComPreco ?? 0) > 0)

/// Análise por família (presença + preço médio) e planilha detalhada: nasceu na
/// Bombril/Baly e virou o formato de todos os dashboards desta tela.
const ehBombril = computed(() => true)
const familias = computed(() => dashboard.value?.porFamilia ?? [])

/// A API devolve o acumulado da família: `total` = itens × visitas e
/// `presentes` = quantas vezes o item estava lá, somando todas as lojas. Isso
/// dava números como 108/300, que ninguém lê — parecia contagem de catálogo.
///
/// Dividindo os dois pelo número de visitas, sobra a leitura que o time usa:
/// quantos itens da família a loja TÍPICA tem, contra o mix completo dela.
/// 108/300 vira 3,6 de 10 — mesmo percentual, agora comparável ao catálogo.
const totalVisitas = computed(() => dashboard.value?.kpis?.totalVisitas ?? 0)

/// tamanho do mix da família (SKUs no catálogo)
function mixDaFamilia(f: { total: number }) {
  if (!totalVisitas.value) return f.total
  return Math.round(f.total / totalVisitas.value)
}

/// média de itens da família encontrados por loja
function mediaEmLoja(f: { presentes: number }) {
  if (!totalVisitas.value) return f.presentes
  const v = f.presentes / totalVisitas.value
  // uma casa decimal: "3,6 de 10" diz mais que "4 de 10" quando a base é grande
  return Math.round(v * 10) / 10
}

/// São 44 famílias — mostrar todas de uma vez toma a tela inteira. O padrão é
/// recortar as que importam para agir: as de menor presença (onde falta mix).
/// O `porFamilia` já vem ordenado da maior para a menor cobertura.
/// total avaliado = SIM + NÃO (cada visita é medida contra a grade do catálogo)
const itensAvaliados = computed(() => {
  const k = dashboard.value?.kpis
  if (!k) return null
  return (k.itensPresentes ?? 0) + (k.itensAusentes ?? 0)
})

/// filtros da tela, no formato que a API espera — usado pelo dashboard e pela planilha
function paramsFiltro() {
  return {
    dataInicio: filtroDataInicio.value ? formatarDataParam(filtroDataInicio.value) : undefined,
    dataFim: filtroDataFim.value ? formatarDataParam(filtroDataFim.value) : undefined,
    filial: filtroFilial.value || undefined,
    canal: filtroCanal.value || undefined,
    colaborador: filtroColaborador.value || undefined,
  }
}

/// Exporta a pesquisa detalhada em Excel. Monta no próprio navegador a partir
/// da lista bruta de submissões, respeitando os filtros ativos na tela.
const baixandoPlanilha = ref(false)
const avisoPlanilha = ref('')
async function baixarPlanilha() {
  if (!industria.value) return
  baixandoPlanilha.value = true
  avisoPlanilha.value = ''
  try {
    const { data: subs } = await api.get<SubmissaoBruta[]>(
      `/industrias/${props.slug}/submissoes`,
      { params: paramsFiltro() },
    )
    if (!subs.length) {
      avisoPlanilha.value = 'Nenhuma visita no filtro atual.'
      return
    }
    gerarPlanilhaBombril(industria.value, subs)
  } catch {
    avisoPlanilha.value = 'Não foi possível gerar a planilha.'
  } finally {
    baixandoPlanilha.value = false
  }
}

/// Filtros aplicados na última carga: a lista de localizações acompanha.
const paramsAplicados = ref<Record<string, unknown>>({})

const RECORTE = 10
const verTodasFamilias = ref(false)
const recorteFamilia = ref<'menores' | 'maiores'>('menores')
const familiasVisiveis = computed(() => {
  const lista = familias.value
  if (verTodasFamilias.value) return lista
  return recorteFamilia.value === 'menores'
    ? [...lista].slice(-RECORTE).reverse()
    : lista.slice(0, RECORTE)
})

const props = defineProps<{ slug: string }>()
const router = useRouter()

const industria = ref<IndustriaDetalhe | null>(null)
const dashboard = ref<DashboardData | null>(null)
const carregando = ref(true)
const erro = ref(false)
const imagemZoom = ref<string | null>(null)
function labelPergunta(p: string) {
  return p === 'planograma' ? 'Planograma correto?' : p === 'material' ? 'Material implementado?' : p
}

const filtroDataInicio = ref<Date | null>(null)
const filtroDataFim = ref<Date | null>(null)
const filtroFilial = ref<string | null>(null)
const filtroCanal = ref<string | null>(null)
const filtroColaborador = ref('')

const opcoesCanalFiltro = computed(() =>
  (industria.value?.canais ?? []).map((c) => ({ label: c.nome, value: c.codigo })),
)

const filtrosAtivos = computed(() =>
  Boolean(filtroDataInicio.value || filtroDataFim.value || filtroFilial.value || filtroCanal.value || filtroColaborador.value),
)

function formatarDataParam(d: Date) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function limparFiltros() {
  filtroDataInicio.value = null
  filtroDataFim.value = null
  filtroFilial.value = null
  filtroCanal.value = null
  filtroColaborador.value = ''
  carregar()
}

function corPct(pct: number | null | undefined) {
  if (pct === null || pct === undefined) return '#9ca3af'
  if (pct >= 80) return '#10b981'
  if (pct >= 60) return '#f59e0b'
  return '#ef4444'
}

function formatarData(iso: string) {
  return formatarDataBr(iso)
}

async function carregar() {
  carregando.value = true
  erro.value = false
  try {
    const params = paramsFiltro()
    paramsAplicados.value = params
    const [{ data: ind }, { data: dash }] = await Promise.all([
      api.get<IndustriaDetalhe>(`/industrias/${props.slug}`),
      api.get<DashboardData>(`/industrias/${props.slug}/dashboard`, { params }),
    ])
    industria.value = ind
    dashboard.value = dash
  } catch {
    erro.value = true
  } finally {
    carregando.value = false
  }
}

onMounted(carregar)
watch(() => props.slug, carregar)
</script>

<template>
  <div class="min-h-screen bg-gray-100 pb-16">
    <header class="bg-gray-900 text-white px-4 sm:px-6 py-4 flex items-center justify-between gap-2 sticky top-0 z-10">
      <div class="min-w-0">
        <h1 class="text-base sm:text-lg font-bold truncate">{{ industria?.nome ?? 'Dashboard' }}</h1>
        <p class="text-xs opacity-70">Painel de conformidade</p>
      </div>
      <Button label="Voltar" severity="secondary" text @click="router.push('/')" />
    </header>

    <main class="max-w-6xl mx-auto p-4 sm:p-6" v-if="!carregando">
      <div v-if="erro" class="text-center text-red-500 py-20 px-4">
        Não foi possível carregar os dados. Tente novamente mais tarde.
      </div>

      <template v-else>
        <div class="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <h2 class="font-bold text-sm border-b pb-2 mb-3">Filtros</h2>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div class="flex flex-col gap-1">
              <label class="text-xs font-semibold text-gray-500">Data início</label>
              <Calendar v-model="filtroDataInicio" dateFormat="dd/mm/yy" showIcon class="w-full" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-xs font-semibold text-gray-500">Data fim</label>
              <Calendar v-model="filtroDataFim" dateFormat="dd/mm/yy" showIcon class="w-full" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-xs font-semibold text-gray-500">Filial</label>
              <Dropdown v-model="filtroFilial" :options="FILIAIS" placeholder="Todas" showClear class="w-full" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-xs font-semibold text-gray-500">Canal</label>
              <Dropdown v-model="filtroCanal" :options="opcoesCanalFiltro" optionLabel="label" optionValue="value" placeholder="Todos" showClear class="w-full" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-xs font-semibold text-gray-500">Colaborador</label>
              <InputText v-model="filtroColaborador" placeholder="Nome do colaborador" />
            </div>
          </div>
          <div class="flex gap-2 mt-3">
            <Button label="Aplicar filtros" size="small" @click="carregar" />
            <Button label="Limpar" severity="secondary" text size="small" @click="limparFiltros" />
          </div>
        </div>

        <div v-if="!dashboard?.kpis" class="text-center text-gray-400 py-20 px-4">
          <template v-if="filtrosAtivos">
            Nenhum resultado para os filtros aplicados.
            <div class="text-sm mt-1">Confira o período selecionado ou <button type="button" class="text-blue-600 font-semibold underline" @click="limparFiltros">limpe os filtros</button>.</div>
          </template>
          <template v-else>
            Nenhum dado encontrado para esta indústria ainda.
          </template>
        </div>

        <template v-else>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div class="bg-white rounded-xl shadow-sm p-4 border-l-4" style="border-color:#111827">
            <div class="text-2xl">🏪</div>
            <div class="text-2xl font-extrabold text-gray-800">{{ dashboard.kpis.totalLojas }}</div>
            <div class="text-xs text-gray-500 font-semibold">Lojas Visitadas</div>
          </div>
          <div class="bg-white rounded-xl shadow-sm p-4 border-l-4" style="border-color:#374151">
            <div class="text-2xl">📋</div>
            <div class="text-2xl font-extrabold text-gray-800">{{ dashboard.kpis.totalVisitas }}</div>
            <div class="text-xs text-gray-500 font-semibold">Total de Visitas</div>
          </div>
          <div class="bg-white rounded-xl shadow-sm p-4 border-l-4" :style="{ borderColor: corPct(dashboard.kpis.pctItensPresentes) }">
            <div class="text-2xl">✅</div>
            <div class="text-2xl font-extrabold" :style="{ color: corPct(dashboard.kpis.pctItensPresentes) }">
              {{ dashboard.kpis.pctItensPresentes ?? '—' }}%
            </div>
            <div class="text-xs text-gray-500 font-semibold">Itens Presentes</div>
          </div>
          <div class="bg-white rounded-xl shadow-sm p-4 border-l-4" style="border-color:#111827">
            <div class="text-2xl">📊</div>
            <div class="text-2xl font-extrabold text-gray-800">{{ dashboard.kpis.canaisAtivos }}</div>
            <div class="text-xs text-gray-500 font-semibold">Canais Ativos</div>
          </div>
        </div>

        <!-- Resultado da pesquisa de preço: só aparece quando houve preço coletado -->
        <div v-if="temPreco" class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div class="bg-white rounded-xl shadow-sm p-4 border-l-4" style="border-color:#10b981">
            <div class="text-2xl">✅</div>
            <div class="text-2xl font-extrabold text-emerald-600">{{ dashboard.kpis.itensPresentes ?? '—' }}</div>
            <div class="text-xs text-gray-500 font-semibold">Itens SIM</div>
          </div>
          <div class="bg-white rounded-xl shadow-sm p-4 border-l-4" style="border-color:#ef4444">
            <div class="text-2xl">❌</div>
            <div class="text-2xl font-extrabold text-red-500">{{ dashboard.kpis.itensAusentes ?? '—' }}</div>
            <div class="text-xs text-gray-500 font-semibold">Itens NÃO</div>
          </div>
          <div
            v-if="dashboard.kpis.mediaProdutosPorLoja != null"
            class="bg-white rounded-xl shadow-sm p-4 border-l-4"
            style="border-color:#0f766e"
          >
            <div class="text-2xl">📦</div>
            <div class="text-2xl font-extrabold text-teal-700">
              {{ dashboard.kpis.mediaProdutosPorLoja.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) }}
            </div>
            <div class="text-xs text-gray-500 font-semibold">Média de produtos por loja</div>
          </div>
          <div
            v-if="itensAvaliados"
            class="bg-white rounded-xl shadow-sm p-4 border-l-4"
            style="border-color:#6366f1"
          >
            <div class="text-2xl">🔎</div>
            <div class="text-2xl font-extrabold text-indigo-600">
              {{ itensAvaliados.toLocaleString('pt-BR') }}
            </div>
            <div class="text-xs text-gray-500 font-semibold">
              Itens avaliados
              <span class="block text-[11px] text-gray-400 font-normal">
                {{ dashboard.kpis.totalVisitas }} visitas × {{ Math.round(itensAvaliados / dashboard.kpis.totalVisitas) }} itens da grade
              </span>
            </div>
          </div>
        </div>

        <!-- Exportação detalhada em Excel -->
        <div v-if="ehBombril" class="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 class="font-bold text-sm mb-1">📗 Planilha detalhada da pesquisa</h2>
              <p class="text-xs text-gray-400">
                Excel com Resumo, Por Cliente, Por Família, Cliente x Família, Por Canal e Itens
                (linha a linha, com preço), mais a aba Localização com o
                link do Google Maps de cada visita. Respeita os filtros aplicados acima.
              </p>
              <p v-if="avisoPlanilha" class="text-xs font-semibold text-red-500 mt-1">{{ avisoPlanilha }}</p>
            </div>
            <Button
              icon="pi pi-download"
              label="Baixar Excel"
              size="small"
              :loading="baixandoPlanilha"
              @click="baixarPlanilha"
            />
          </div>
        </div>

        <ChecklistsPorDia :dias="dashboard.porDia ?? []" />

        <LocalizacaoVisitas :slug="props.slug" :params="paramsAplicados" />

        <!-- Presença e preço por família — só a Bombril usa esse recorte -->
        <div v-if="ehBombril && familias.length" class="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
            <h2 class="font-bold text-sm">📦 Presença e Preço Médio por Família</h2>
            <div class="flex items-center gap-1 text-[11px] font-semibold">
              <button
                type="button"
                class="px-2 py-1 rounded-md border"
                :class="!verTodasFamilias && recorteFamilia === 'menores' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-300'"
                @click="verTodasFamilias = false; recorteFamilia = 'menores'"
              >
                Menor presença
              </button>
              <button
                type="button"
                class="px-2 py-1 rounded-md border"
                :class="!verTodasFamilias && recorteFamilia === 'maiores' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-300'"
                @click="verTodasFamilias = false; recorteFamilia = 'maiores'"
              >
                Maior presença
              </button>
              <button
                type="button"
                class="px-2 py-1 rounded-md border"
                :class="verTodasFamilias ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-300'"
                @click="verTodasFamilias = true"
              >
                Todas ({{ familias.length }})
              </button>
            </div>
          </div>
          <p class="text-xs text-gray-400 mb-3">
            {{ verTodasFamilias ? `As ${familias.length} famílias do catálogo.` : `As ${RECORTE} famílias de ${recorteFamilia === 'menores' ? 'menor' : 'maior'} cobertura.` }}
            <strong>Em loja</strong> é a média de itens encontrados por visita, contra o
            <strong>mix completo</strong> da família — média de {{ totalVisitas }} visita(s).
            O preço médio só é comparável dentro da própria família — por isso não há um preço médio geral.
          </p>
          <div class="hidden sm:flex items-center gap-3 text-[10px] font-bold text-gray-400 uppercase mb-1">
            <span class="w-48 shrink-0">Família</span>
            <span class="flex-1">Presença</span>
            <span class="w-11 text-right shrink-0">%</span>
            <!-- era o acumulado (108/300), que parecia contagem de catálogo.
                 Agora: média por loja contra o mix da família (3,6 / 10). -->
            <span class="w-20 text-right shrink-0">Em loja / mix</span>
            <span class="w-20 text-right shrink-0">Preço médio</span>
          </div>
          <!-- com "Todas" a lista rola dentro do próprio card, sem esticar a página -->
          <div :class="verTodasFamilias ? 'max-h-80 overflow-y-auto pr-1' : ''">
            <div
              v-for="f in familiasVisiveis"
              :key="f.categoria"
              class="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-3 py-1 border-b last:border-none"
              :title="`${f.categoria}: a loja típica tem ${mediaEmLoja(f).toLocaleString('pt-BR')} dos ${mixDaFamilia(f)} itens do mix (${f.presentes} presenças em ${totalVisitas} visitas)`"
            >
              <span class="w-full sm:w-48 shrink-0 text-xs font-semibold text-gray-700 truncate">{{ f.categoria }}</span>
              <div class="flex items-center gap-3 flex-1">
                <div class="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div class="h-full rounded-full" :style="{ width: f.pctPresenca + '%', backgroundColor: corPct(f.pctPresenca) }"></div>
                </div>
                <span class="w-11 text-right text-xs font-extrabold shrink-0" :style="{ color: corPct(f.pctPresenca) }">{{ f.pctPresenca }}%</span>
                <span class="w-20 text-right text-[11px] text-gray-400 shrink-0 tabular-nums">
                  <strong class="text-gray-600">{{ mediaEmLoja(f).toLocaleString('pt-BR') }}</strong>
                  de {{ mixDaFamilia(f) }}
                </span>
                <span class="w-20 text-right text-[11px] font-semibold text-gray-600 shrink-0 tabular-nums">{{ moeda(f.precoMedio) }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <h2 class="font-bold text-sm mb-4">📊 Mix por Canal — % Conformidade</h2>
          <div v-for="m in dashboard.mixPorCanal" :key="m.canal" class="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 mb-3">
            <div class="w-full sm:w-40 text-xs font-semibold text-gray-700 shrink-0">{{ m.canal }}</div>
            <div class="flex items-center gap-3">
              <ProgressBar :value="m.pctConformidade" :showValue="false" class="flex-1 sm:w-auto h-4" />
              <div class="w-14 text-right text-sm font-extrabold shrink-0" :style="{ color: corPct(m.pctConformidade) }">
                {{ m.pctConformidade }}%
              </div>
              <div class="w-20 text-xs text-gray-400 shrink-0">{{ m.totalVisitas }} visita(s)</div>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <h2 class="font-bold text-sm mb-4">🏪 Cobertura de Itens por Loja</h2>
          <div v-for="(item, i) in dashboard.itensPorLoja" :key="item.cliente" class="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 py-2 border-b last:border-none">
            <span class="w-8 text-sm font-bold shrink-0">{{ i + 1 }}.</span>
            <div class="flex-1 min-w-[120px]">
              <div class="text-sm font-bold text-gray-800 truncate">{{ item.cliente }}</div>
              <div class="text-xs text-gray-400 truncate">{{ item.filial }} · {{ item.canal }} · {{ formatarData(item.dataVisita) }}</div>
            </div>
            <ProgressBar :value="item.pct ?? 0" :showValue="false" class="w-24 sm:w-32 h-3.5 shrink-0" />
            <div class="w-14 text-right text-sm font-extrabold shrink-0" :style="{ color: corPct(item.pct) }">
              {{ item.pct === null ? '—' : item.pct + '%' }}
            </div>
            <div class="w-16 text-right text-xs text-gray-400 shrink-0">{{ item.presentes }}/{{ item.total }}</div>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <h2 class="font-bold text-sm mb-1">🎯 Oportunidades por Loja — Itens Ausentes</h2>
          <p class="text-xs text-gray-400 mb-4">Itens não encontrados na última visita, agrupados por categoria.</p>
          <Accordion>
            <AccordionTab v-for="op in dashboard.oportunidades" :key="op.cliente">
              <template #header>
                <div class="flex flex-wrap items-center justify-between w-full gap-2 sm:gap-3">
                  <span class="font-bold text-sm truncate max-w-full">🏪 {{ op.cliente }}</span>
                  <span class="text-xs text-gray-400">{{ op.filial }} · {{ op.canal }} · {{ formatarData(op.dataVisita) }}</span>
                  <Tag v-if="op.totalAusentes > 0" :value="`${op.totalAusentes} ausente(s)`" severity="danger" />
                  <Tag v-else value="Completo" severity="success" />
                  <button
                    v-if="op.totalAusentes > 0 || temPreco"
                    type="button"
                    class="text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg px-3 py-1.5 flex items-center gap-1 shrink-0"
                    @click.stop="baixarPdf(op)"
                  >
                    <i class="pi pi-file-pdf text-[11px]"></i> PDF
                  </button>
                </div>
              </template>
              <div v-if="op.porCategoria.length === 0" class="text-emerald-600 font-semibold text-sm">
                ✅ Todos os itens estão presentes nessa loja!
              </div>
              <div v-for="cat in op.porCategoria" :key="cat.categoria" class="mb-3">
                <div class="text-xs font-bold text-gray-500 uppercase mb-2">{{ cat.categoria }} — {{ cat.itens.length }} ausente(s)</div>
                <div class="flex flex-col gap-1">
                  <div v-for="item in cat.itens" :key="item.nome" class="text-xs font-semibold bg-red-50 text-red-600 rounded-md px-3 py-1.5">
                    • {{ item.nome }}
                  </div>
                </div>
              </div>

              <!-- Itens marcados SIM, com o preço pesquisado -->
              <div v-if="temPreco && op.presentesPorCategoria?.length" class="mt-4 pt-3 border-t">
                <div class="text-xs font-bold text-emerald-600 uppercase mb-2">
                  Itens presentes — {{ op.totalPresentes }} item(ns)
                </div>
                <div v-for="cat in op.presentesPorCategoria" :key="cat.categoria" class="mb-3">
                  <div class="text-xs font-bold text-gray-500 uppercase mb-2">{{ cat.categoria }}</div>
                  <div class="flex flex-col gap-1">
                    <div
                      v-for="item in cat.itens"
                      :key="item.nome"
                      class="text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-md px-3 py-1.5 flex justify-between gap-2"
                    >
                      <span class="truncate">• {{ item.nome }}</span>
                      <span class="shrink-0 tabular-nums">{{ moeda(item.preco) }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </AccordionTab>
          </Accordion>
        </div>

        <div v-if="dashboard.fotosPorVisita && dashboard.fotosPorVisita.length" class="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <h2 class="font-bold text-sm mb-1">📷 Fotos das visitas</h2>
          <p class="text-xs text-gray-400 mb-4">Planograma e material de merchandising registrados por marca.</p>
          <div class="flex flex-col gap-5">
            <div v-for="(v, i) in dashboard.fotosPorVisita" :key="i" class="border-b last:border-none pb-4 last:pb-0">
              <div class="flex flex-wrap items-center gap-2 mb-2">
                <span class="font-bold text-sm">🏪 {{ v.cliente }}</span>
                <span class="text-xs text-gray-400">{{ v.filial }} · {{ formatarData(v.dataVisita) }} · {{ v.colaborador }}</span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div v-for="(f, j) in v.fotos" :key="j" class="flex flex-col">
                  <img :src="f.fotoUrl" class="w-full h-32 object-cover rounded-lg bg-gray-50 cursor-zoom-in" @click="imagemZoom = f.fotoUrl" />
                  <span class="text-[11px] font-semibold text-gray-600 mt-1">{{ f.marca }}</span>
                  <span class="text-[11px] text-gray-400">{{ labelPergunta(f.pergunta) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm p-5">
          <h2 class="font-bold text-sm mb-4">🏆 Ranking de Lojas — % Itens Presentes</h2>
          <div class="overflow-x-auto">
            <DataTable :value="dashboard.ranking" size="small" stripedRows class="min-w-[520px]">
              <Column field="cliente" header="Loja" />
              <Column field="canal" header="Canal" />
              <Column field="filial" header="Filial" />
              <Column header="Itens">
                <template #body="{ data }">{{ data.presentes }}/{{ data.total }}</template>
              </Column>
              <Column header="Score">
                <template #body="{ data }">
                  <span class="font-extrabold" :style="{ color: corPct(data.pct) }">{{ data.pct === null ? '—' : data.pct + '%' }}</span>
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
        </template>
      </template>
    </main>

    <div v-if="imagemZoom" class="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4" @click="imagemZoom = null">
      <img :src="imagemZoom" class="max-w-full max-h-full object-contain" />
    </div>
  </div>
</template>
