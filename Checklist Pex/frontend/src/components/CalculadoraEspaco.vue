<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Dropdown from 'primevue/dropdown'
import { REGIOES, REGIAO_DA_FILIAL, type Regiao, type TabelaEspaco } from '../constants/mondelezEspaco'

/// Calculadora de espaço em loja: o promotor mede em cm e o app compara o %
/// com a meta da região da filial. Ver `TabelaEspaco` para os dois modos.
const props = defineProps<{ filial: string; tabela: TabelaEspaco }>()
/// true = tudo que foi medido está dentro da meta; false = algo fora;
/// undefined = nada medido ainda
/// `medidas` = resumo em texto do que foi medido (vai para dashboard e PDF)
const emit = defineEmits<{ resultado: [valor: boolean | undefined]; medidas: [texto: string | undefined] }>()

const regiaoEscolhida = ref<Regiao | null>(null)
const regiao = computed<Regiao | null>(() => REGIAO_DA_FILIAL[props.filial] ?? regiaoEscolhida.value)

const distribuicao = computed(() => props.tabela.modo === 'distribuicao')

const medidas = ref<Record<string, { total: number | null; mdlz: number | null }>>(
  Object.fromEntries(props.tabela.segmentos.map((s) => [s.id, { total: null, mdlz: null }])),
)
/// só no modo distribuição: espaço total da categoria, digitado uma vez
const totalCategoria = ref<number | null>(null)

interface Linha {
  id: string
  nome: string
  descricao: string
  meta: number | null
  pct: number | null
  invalido: boolean
  dentro: boolean | null
  faltam: number
}

/// campo apagado vira "" no v-model.number: tratar como não medido
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/// parte / total contra a meta; `faltam` = cm que a parte precisa ganhar com o
/// total fixo (o espaço sai de quem está acima): (parte + x) / total >= meta
function avaliar(parteBruta: number | null, totalBruto: number | null, meta: number | null) {
  const parte = num(parteBruta)
  const total = num(totalBruto)
  const medido = total != null && total > 0 && parte != null
  const pct = medido ? Math.round((parte! / total!) * 1000) / 10 : null
  const invalido = medido && parte! > total!
  const dentro = pct != null && meta != null && !invalido ? pct >= meta : null
  const faltam = dentro === false ? Math.ceil((meta! / 100) * total! - parte! - 1e-9) : 0
  return { pct, invalido, dentro, faltam }
}

/// soma dos cm Mondelez de todos os segmentos medidos
const somaMdlz = computed(() => {
  const vals = props.tabela.segmentos.map((s) => num(medidas.value[s.id].mdlz)).filter((v): v is number => v != null)
  return vals.length ? vals.reduce((a, v) => a + v, 0) : null
})

/// soma dos totais dos segmentos medidos (modo segmento)
const somaTotal = computed(() => {
  const ms = props.tabela.segmentos
    .map((s) => ({ total: num(medidas.value[s.id].total), mdlz: num(medidas.value[s.id].mdlz) }))
    .filter((m) => m.total != null && m.total > 0)
  if (!ms.length) return { total: null, mdlz: null }
  return { total: ms.reduce((a, m) => a + m.total!, 0), mdlz: ms.reduce((a, m) => a + (m.mdlz ?? 0), 0) }
})

const linhas = computed<Linha[]>(() => {
  if (!regiao.value) return []
  const metas = props.tabela.metas[regiao.value]
  return props.tabela.segmentos.map((s, i) => {
    const { total, mdlz } = medidas.value[s.id]
    if (distribuicao.value) {
      /// a marca é fatia do espaço Mondelez ideal: Tang 89% de 65% = 57,9% da
      /// categoria. Medir contra a soma das marcas daria 100% com uma marca só.
      const metaMdlz = props.tabela.metaTotal?.[regiao.value!] ?? 100
      const meta = Math.round(metas[i] * metaMdlz) / 100
      const descricao = `${metas[i]}% do espaço Mondelez (${metaMdlz}% da categoria)`
      return { ...s, descricao, meta, ...avaliar(mdlz, totalCategoria.value, meta) }
    }
    const meta = metas[i]
    return { ...s, meta, ...avaliar(mdlz, total, meta) }
  })
})

const linhaTotal = computed<Linha | null>(() => {
  const metaTotal = props.tabela.metaTotal
  if (!metaTotal || !regiao.value) return null
  const meta = metaTotal[regiao.value]
  const r = distribuicao.value
    ? avaliar(somaMdlz.value, totalCategoria.value, meta)
    : avaliar(somaTotal.value.mdlz, somaTotal.value.total, meta)
  return { id: 'total', nome: props.tabela.nomeTotal ?? 'Total', descricao: '', meta, ...r }
})

const avaliadas = computed(() =>
  [...linhas.value, ...(linhaTotal.value ? [linhaTotal.value] : [])].filter((l) => l.dentro !== null),
)
const foraDaMeta = computed(() => avaliadas.value.filter((l) => !l.dentro))

watch(
  avaliadas,
  (a) => emit('resultado', a.length ? a.every((l) => l.dentro) : undefined),
  { deep: true },
)

/// cm medidos da linha (parte / total), na mesma regra de `linhas`/`linhaTotal`
function cmDaLinha(l: Linha): [number | null, number | null] {
  if (l.id === 'total')
    return distribuicao.value ? [somaMdlz.value, num(totalCategoria.value)] : [somaTotal.value.mdlz, somaTotal.value.total]
  const m = medidas.value[l.id]
  return distribuicao.value ? [num(m.mdlz), num(totalCategoria.value)] : [num(m.mdlz), num(m.total)]
}

watch(
  [avaliadas, regiao],
  ([a, r]) => {
    if (!a.length) return emit('medidas', undefined)
    const linhasTexto = a.map((l) => {
      const [parte, total] = cmDaLinha(l)
      return `${l.nome}: ${parte} de ${total} cm = ${l.pct}% (meta ${l.meta}%) ${rotulo(l)}`
    })
    emit('medidas', [`Região ${r}`, ...linhasTexto].join('\n'))
  },
  { deep: true, immediate: true },
)

function rotulo(l: Linha) {
  return l.dentro ? 'DENTRO' : `FORA: faltam ${l.faltam} cm`
}
</script>

<template>
  <div class="rounded-xl border border-gray-200 bg-gray-50 p-3 mb-2">
    <div class="flex items-center justify-between gap-2 mb-2">
      <h3 class="text-xs font-bold text-gray-700 uppercase">Calculadora de espaço</h3>
      <span v-if="regiao" class="text-[11px] font-semibold bg-gray-800 text-white rounded-full px-2 py-0.5">
        {{ regiao }}
      </span>
    </div>

    <div v-if="!props.filial" class="text-xs text-gray-500">Selecione a filial acima para carregar as metas da região.</div>

    <template v-else>
      <div v-if="!REGIAO_DA_FILIAL[props.filial]" class="flex flex-col gap-1 mb-3">
        <label class="text-xs font-semibold text-gray-500">Região da loja (filial {{ props.filial }} sem região cadastrada)</label>
        <Dropdown v-model="regiaoEscolhida" :options="REGIOES" placeholder="Selecione a região" />
      </div>

      <template v-if="regiao">
        <p class="text-[11px] text-gray-500 mb-2">
          <template v-if="distribuicao">
            Meça em centímetros o espaço total da categoria (todas as marcas) e depois só os cm de cada marca Mondelez.
          </template>
          <template v-else>
            Meça em centímetros o segmento inteiro (todas as marcas) e só a parte Mondelez.
            Deixe em branco o segmento que a loja não trabalha.
          </template>
        </p>

        <!-- modo distribuição: total da categoria digitado uma vez, no topo -->
        <div v-if="distribuicao" class="flex items-center gap-2 pb-2 mb-1 border-b border-gray-200">
          <span class="text-sm font-semibold text-gray-800 flex-1">Espaço total da categoria</span>
          <input
            v-model.number="totalCategoria"
            type="number" inputmode="decimal" min="0" placeholder="Total cm"
            class="w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
          />
        </div>

        <div class="flex flex-col divide-y divide-gray-200">
          <div v-for="l in linhas" :key="l.id" class="py-2">
            <div class="flex items-baseline justify-between gap-2">
              <div class="min-w-0">
                <span class="text-sm font-semibold text-gray-800">{{ l.nome }}</span>
                <span class="block text-[11px] text-gray-500">{{ l.descricao }}</span>
              </div>
              <span class="text-xs text-gray-500 shrink-0">meta {{ l.meta }}%</span>
            </div>
            <div class="flex items-center gap-2 mt-1">
              <input
                v-if="!distribuicao"
                v-model.number="medidas[l.id].total"
                type="number" inputmode="decimal" min="0" placeholder="Total cm"
                class="w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
              />
              <input
                v-model.number="medidas[l.id].mdlz"
                type="number" inputmode="decimal" min="0" :placeholder="distribuicao ? 'cm' : 'MDLZ cm'"
                class="w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
              />
              <span v-if="l.invalido" class="text-xs font-semibold text-red-600">Mondelez maior que o total</span>
              <template v-else-if="l.pct != null">
                <span class="text-sm font-bold w-14 text-right">{{ l.pct }}%</span>
                <span
                  class="text-[11px] font-bold rounded-full px-2 py-0.5"
                  :class="l.dentro ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'"
                >{{ rotulo(l) }}</span>
              </template>
            </div>
          </div>

          <!-- total: sempre calculado, nunca digitado -->
          <div v-if="linhaTotal" class="py-2 border-t-2 border-gray-400">
            <div class="flex items-baseline justify-between gap-2">
              <div class="min-w-0">
                <span class="text-sm font-semibold text-gray-800">{{ linhaTotal.nome }}</span>
                <span class="block text-[11px] text-gray-500">
                  {{ distribuicao ? 'Soma das marcas Mondelez ÷ total da categoria' : 'Soma automática dos segmentos' }}
                </span>
              </div>
              <span class="text-xs text-gray-500 shrink-0">meta {{ linhaTotal.meta }}%</span>
            </div>
            <div class="flex items-center gap-2 mt-1">
              <span v-if="!distribuicao" class="w-24 rounded-lg bg-gray-200 px-2 py-1.5 text-sm text-gray-700">{{ somaTotal.total ?? '—' }}</span>
              <span class="w-24 rounded-lg bg-gray-200 px-2 py-1.5 text-sm text-gray-700">{{ distribuicao ? (somaMdlz ?? '—') : (somaTotal.mdlz ?? '—') }}</span>
              <span v-if="linhaTotal.invalido" class="text-xs font-semibold text-red-600">Mondelez maior que o total</span>
              <template v-else-if="linhaTotal.pct != null">
                <span class="text-sm font-bold w-14 text-right">{{ linhaTotal.pct }}%</span>
                <span
                  class="text-[11px] font-bold rounded-full px-2 py-0.5"
                  :class="linhaTotal.dentro ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'"
                >{{ rotulo(linhaTotal) }}</span>
              </template>
            </div>
          </div>
        </div>

        <div
          v-if="avaliadas.length"
          class="mt-3 rounded-lg px-3 py-2 text-sm font-semibold"
          :class="foraDaMeta.length ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'"
        >
          <template v-if="!foraDaMeta.length">Espaço dentro da meta em tudo que foi medido.</template>
          <template v-else>Fora da meta em: {{ foraDaMeta.map((l) => l.nome).join(', ') }}.</template>
        </div>
      </template>
    </template>
  </div>
</template>
