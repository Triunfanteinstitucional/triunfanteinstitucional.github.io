<script setup lang="ts">
import ChecklistsPorDia from '../../components/ChecklistsPorDia.vue'
import PlanilhaPesquisa from '../../components/PlanilhaPesquisa.vue'
import LocalizacaoVisitas from '../../components/LocalizacaoVisitas.vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import api from '../../api/client'
import { gerarPdfOportunidades } from '../../utils/gerarPdfOportunidades'
import { formatarDataBr } from '../../utils/data'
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
import { FILIAIS } from '../../constants/filiais'

const router = useRouter()
const dashboard = ref<any>(null)

// erros de execução = alguma pergunta (sortimento/planograma/share) respondida NÃO
function errosExecucao(op: any): number {
  return (op.perguntas ?? []).filter((p: any) => p.resposta === false).length
}
function temPendencia(op: any): boolean {
  return op.totalAusentes > 0 || errosExecucao(op) > 0
}

function baixarPdf(op: any) {
  gerarPdfOportunidades({
    industria: 'Mondelez',
    cliente: op.cliente,
    filial: op.filial,
    canal: op.canal,
    colaborador: op.colaborador ?? '',
    dataVisita: op.dataVisita,
    totalAusentes: op.totalAusentes,
    grupos: (op.porSecao ?? []).map((s: any) => ({ titulo: s.secao, itens: s.itens })),
    perguntas: op.perguntas ?? [],
  })
}
const carregando = ref(true)
const erro = ref(false)

const filtroDataInicio = ref<Date | null>(null)
const filtroDataFim = ref<Date | null>(null)
const filtroFilial = ref<string | null>(null)
const filtroCanal = ref<string | null>(null)
const filtroColaborador = ref('')
const opcoesCanalFiltro = ref<{ label: string; value: string }[]>([])

function formatarDataParam(d: Date) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

const filtrosAtivos = computed(() =>
  Boolean(filtroDataInicio.value || filtroDataFim.value || filtroFilial.value || filtroCanal.value || filtroColaborador.value),
)

function limparFiltros() {
  filtroDataInicio.value = null
  filtroDataFim.value = null
  filtroFilial.value = null
  filtroCanal.value = null
  filtroColaborador.value = ''
  carregar()
}

function cor(pct: number | null | undefined) {
  if (pct === null || pct === undefined) return '#9ca3af'
  if (pct >= 80) return '#10b981'
  if (pct >= 60) return '#f59e0b'
  return '#ef4444'
}

function formatarData(iso: string) {
  return formatarDataBr(iso)
}

/// Filtros aplicados na última carga: a lista de localizações acompanha.
const paramsAplicados = ref<Record<string, unknown>>({})

async function carregar() {
  carregando.value = true
  erro.value = false
  try {
    const params = {
      dataInicio: filtroDataInicio.value ? formatarDataParam(filtroDataInicio.value) : undefined,
      dataFim: filtroDataFim.value ? formatarDataParam(filtroDataFim.value) : undefined,
      filial: filtroFilial.value || undefined,
      canal: filtroCanal.value || undefined,
      colaborador: filtroColaborador.value || undefined,
    }
    paramsAplicados.value = params
    const { data } = await api.get('/mondelez/dashboard', { params })
    dashboard.value = data
  } catch {
    erro.value = true
  } finally {
    carregando.value = false
  }
}

onMounted(async () => {
  carregar()
  try {
    const { data } = await api.get('/mondelez/canais')
    opcoesCanalFiltro.value = (data.canais ?? []).map((c: { id: string; nome: string }) => ({ label: c.nome, value: c.id }))
  } catch {
    opcoesCanalFiltro.value = []
  }
})
</script>

<template>
  <div class="min-h-screen bg-gray-100 pb-16">
    <header class="bg-gray-900 text-white px-4 sm:px-6 py-4 flex items-center justify-between gap-2 sticky top-0 z-10">
      <div class="min-w-0">
        <h1 class="text-base sm:text-lg font-bold truncate">Mondelez</h1>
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
            Nenhum dado encontrado ainda.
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
          <div class="bg-white rounded-xl shadow-sm p-4 border-l-4" :style="{ borderColor: cor(dashboard.kpis.pctItensPresentes) }">
            <div class="text-2xl">✅</div>
            <div class="text-2xl font-extrabold" :style="{ color: cor(dashboard.kpis.pctItensPresentes) }">{{ dashboard.kpis.pctItensPresentes }}%</div>
            <div class="text-xs text-gray-500 font-semibold">Itens Presentes</div>
          </div>
          <div class="bg-white rounded-xl shadow-sm p-4 border-l-4" style="border-color:#111827">
            <div class="text-2xl">📊</div>
            <div class="text-2xl font-extrabold text-gray-800">{{ dashboard.kpis.canaisAtivos }}</div>
            <div class="text-xs text-gray-500 font-semibold">Canais Ativos</div>
          </div>
        </div>

        <PlanilhaPesquisa slug="mondelez" :params="paramsAplicados" />

        <ChecklistsPorDia :dias="dashboard.porDia ?? []" />

        <LocalizacaoVisitas slug="mondelez" :params="paramsAplicados" />

        <div class="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <h2 class="font-bold text-sm mb-4">📊 Mix por Canal</h2>
          <div v-for="m in dashboard.mixPorCanal" :key="m.canal" class="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 mb-3">
            <div class="w-full sm:w-56 text-xs font-semibold text-gray-700 shrink-0">{{ m.canal }}</div>
            <div class="flex items-center gap-3">
              <ProgressBar :value="m.pctConformidade" :showValue="false" class="flex-1 sm:w-auto h-4" />
              <div class="w-14 text-right text-sm font-extrabold shrink-0" :style="{ color: cor(m.pctConformidade) }">{{ m.pctConformidade }}%</div>
              <div class="w-20 text-xs text-gray-400 shrink-0">{{ m.totalVisitas }} visita(s)</div>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <h2 class="font-bold text-sm mb-1">🎯 Oportunidades por Loja</h2>
          <p class="text-xs text-gray-400 mb-4">Itens não marcados na última visita, por seção.</p>
          <Accordion>
            <AccordionTab v-for="op in dashboard.oportunidades" :key="op.cliente">
              <template #header>
                <div class="flex flex-wrap items-center justify-between w-full gap-2 sm:gap-3">
                  <span class="font-bold text-sm truncate max-w-full">🏪 {{ op.cliente }}</span>
                  <span class="text-xs text-gray-400">{{ op.filial }} · {{ op.canal }} · {{ formatarData(op.dataVisita) }}</span>
                  <Tag v-if="op.totalAusentes > 0" :value="`${op.totalAusentes} ausente(s)`" severity="danger" />
                  <Tag v-if="errosExecucao(op) > 0" :value="`${errosExecucao(op)} execução`" severity="warning" />
                  <Tag v-if="!temPendencia(op)" value="Completo" severity="success" />
                  <button
                    v-if="temPendencia(op)"
                    type="button"
                    class="text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg px-3 py-1.5 flex items-center gap-1 shrink-0"
                    @click.stop="baixarPdf(op)"
                  >
                    <i class="pi pi-file-pdf text-[11px]"></i> PDF
                  </button>
                </div>
              </template>
              <div v-if="op.perguntas?.length" class="mb-4">
                <div class="text-xs font-bold text-gray-500 uppercase mb-2">Perguntas da visita</div>
                <div class="flex flex-col gap-1">
                  <div v-for="(p, i) in op.perguntas" :key="i" class="flex items-center justify-between gap-2 text-xs bg-gray-50 rounded-md px-3 py-1.5">
                    <span class="text-gray-700 font-semibold">
                      {{ p.pergunta }}
                      <span v-if="p.detalhe" class="block font-normal text-gray-500 whitespace-pre-line mt-0.5">{{ p.detalhe }}</span>
                    </span>
                    <Tag v-if="p.resposta !== null || !p.detalhe" :value="p.resposta === null ? '—' : p.resposta ? 'SIM' : 'NÃO'" :severity="p.resposta === null ? 'secondary' : p.resposta ? 'success' : 'danger'" />
                  </div>
                </div>
              </div>
              <div v-if="op.porSecao.length === 0" class="text-emerald-600 font-semibold text-sm">✅ Todos os itens presentes!</div>
              <div v-for="sec in op.porSecao" :key="sec.secao" class="mb-3">
                <div class="text-xs font-bold text-gray-500 uppercase mb-2">{{ sec.secao }} — {{ sec.itens.length }} ausente(s)</div>
                <div class="flex flex-col gap-1">
                  <div v-for="item in sec.itens" :key="item.nome" class="text-xs font-semibold bg-red-50 text-red-600 rounded-md px-3 py-1.5">• {{ item.nome }}</div>
                </div>
              </div>
            </AccordionTab>
          </Accordion>
        </div>

        <div class="bg-white rounded-2xl shadow-sm p-5">
          <h2 class="font-bold text-sm mb-4">🏆 Ranking de Lojas</h2>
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
                  <span class="font-extrabold" :style="{ color: cor(data.pct) }">{{ data.pct === null ? '—' : data.pct + '%' }}</span>
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
        </template>
      </template>
    </main>
  </div>
</template>
