<script setup lang="ts">
/// Ritmo de preenchimento: quantos checklists entraram em cada data de visita.
/// A contagem vem pronta da API (`dashboard.porDia`, já ordenada da data mais
/// recente para a mais antiga) e respeita os filtros aplicados na tela.
import { computed, ref } from 'vue'
import { formatarDataBr } from '../utils/data'

const props = defineProps<{ dias: { dia: string; total: number }[] }>()

const RECORTE = 14
const verTodos = ref(false)

const totalChecklists = computed(() => props.dias.reduce((acc, d) => acc + d.total, 0))
const maxNoDia = computed(() => Math.max(1, ...props.dias.map((d) => d.total)))
const visiveis = computed(() => (verTodos.value ? props.dias : props.dias.slice(0, RECORTE)))
const media = computed(() =>
  props.dias.length ? Math.round((totalChecklists.value / props.dias.length) * 10) / 10 : 0,
)

const DIA_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
function diaSemana(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return DIA_SEMANA[new Date(y, m - 1, d).getDay()]
}
</script>

<template>
  <div class="bg-white rounded-2xl shadow-sm p-5 mb-6">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
      <h2 class="font-bold text-sm">📅 Checklists respondidos por dia</h2>
      <span class="text-[11px] font-semibold text-gray-400">
        {{ totalChecklists }} checklist(s) · {{ dias.length }} dia(s) · média
        {{ media.toLocaleString('pt-BR') }}/dia
      </span>
    </div>
    <p class="text-xs text-gray-400 mb-3">
      Quantidade enviada em cada data de visita. Respeita os filtros acima.
    </p>

    <div v-if="!dias.length" class="text-xs text-gray-400 py-4">
      Nenhum checklist no filtro atual.
    </div>
    <div v-else class="flex flex-col">
      <div
        v-for="d in visiveis"
        :key="d.dia"
        class="flex items-center gap-3 py-1 border-b last:border-none"
      >
        <span class="w-28 shrink-0 text-xs font-semibold text-gray-700 tabular-nums">
          {{ formatarDataBr(d.dia) }}
          <span class="text-gray-400 font-normal">{{ diaSemana(d.dia) }}</span>
        </span>
        <div class="flex-1 h-2.5 rounded-full bg-gray-100 overflow-hidden">
          <div
            class="h-full rounded-full bg-gray-900"
            :style="{ width: (d.total / maxNoDia) * 100 + '%' }"
          ></div>
        </div>
        <span class="w-10 text-right text-xs font-extrabold text-gray-800 shrink-0 tabular-nums">
          {{ d.total }}
        </span>
      </div>
    </div>

    <button
      v-if="dias.length > RECORTE"
      type="button"
      class="mt-3 text-[11px] font-bold text-blue-600"
      @click="verTodos = !verTodos"
    >
      {{ verTodos ? 'Mostrar menos' : `Ver todos os ${dias.length} dias` }}
    </button>
  </div>
</template>
