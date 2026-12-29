<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import api from '../api/client'
import type { Industria } from '../types'
import { repassarPreenchimento } from '../utils/parametrosUrl'

const route = useRoute()
const industrias = ref<Industria[]>([])
const carregando = ref(true)
const erro = ref(false)

// Numeração 1..N segue a ordem alfabética já retornada pela API (1 = AB Mauri, último = Ypê).
// Ex: /?id=1,2,3 mostra só as 3 primeiras indústrias; sem o parâmetro, mostra todas.
const idsFiltro = computed(() => {
  const raw = route.query.id
  const valores = Array.isArray(raw) ? raw : raw != null ? [raw] : []
  const nums = valores
    .flatMap((v) => String(v).split(','))
    .map((v) => Number(v.trim()))
    .filter((n) => Number.isInteger(n) && n > 0)
  return nums.length ? new Set(nums) : null
})

// Filial / vendedor / cliente informados no link da home seguem para o
// checklist, que usa esses valores no lugar dos campos de identificação.
const preenchimento = computed(() => repassarPreenchimento(route.query))

// Indústrias que entraram depois da numeração fechada vão para o fim, na ordem
// em que foram adicionadas — assim os links já distribuídos não mudam de número.
// Medix = 23, Miolo = 24.
const ADICIONADAS_DEPOIS = ['medix', 'miolo']
const industriasOrdenadas = computed(() => [
  ...industrias.value.filter((i) => !ADICIONADAS_DEPOIS.includes(i.id)),
  ...ADICIONADAS_DEPOIS.map((id) => industrias.value.find((i) => i.id === id)).filter(
    (i): i is Industria => !!i,
  ),
])

const industriasExibidas = computed(() => {
  if (!idsFiltro.value) return industriasOrdenadas.value
  return industriasOrdenadas.value.filter((_, i) => idsFiltro.value!.has(i + 1))
})

const LOGOS: Record<string, string> = {
  'marcas-proprias': '/logos/marcas-proprias.png',
  'ab-mauri': '/logos/ab-mauri.webp',
  ype: '/logos/ype.png',
  uau: '/logos/uau.png',
  redbull: '/logos/redbull.png',
  kraft: '/logos/kraft.png',
  mars: '/logos/mars.png',
  'mars-pet': '/logos/mars-pet.png',
  mondelez: '/logos/mondelez.png',
  colgate: '/logos/colgate.png',
  condor: '/logos/condor.png',
  sc: '/logos/sc.png',
  gomes: '/logos/gomes.png',
  hemmer: '/logos/hemmer.png',
  leao: '/logos/leao.png',
  sakura: '/logos/sakura.png',
  arcor: '/logos/arcor.png',
  sufresh: '/logos/sufresh.png',
  panasonic: '/logos/panasonic.svg',
  bombril: '/logos/bombril.png',
  baly: '/logos/baly.png',
  medix: '/logos/medix.png',
  ferrero: '/logos/ferrero.png',
}

onMounted(async () => {
  carregando.value = true
  erro.value = false
  try {
    const { data } = await api.get<Industria[]>('/industrias')
    industrias.value = data
  } catch {
    erro.value = true
  } finally {
    carregando.value = false
  }
})
</script>

<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-gray-900 text-white px-4 sm:px-6 py-4 flex items-center gap-3">
      <img src="/logo-triunfante.png" alt="Triunfante" class="h-8 w-auto sm:h-10 shrink-0" />
      <h1 class="text-base sm:text-lg font-bold">Plano de Excelência Triunfante</h1>
    </header>

    <main class="max-w-5xl lg:max-w-6xl mx-auto p-4 sm:p-6">
      <h2 class="text-base font-semibold text-gray-700 mb-4">Selecione a indústria</h2>

      <div v-if="carregando" class="text-gray-400">Carregando...</div>

      <div v-else-if="erro" class="text-center text-red-500 py-20 px-4">
        Não foi possível carregar os dados. Tente novamente mais tarde.
      </div>

      <div v-else-if="industriasExibidas.length === 0" class="text-center text-gray-400 py-20 px-4">
        Nenhuma indústria encontrada para o filtro informado.
      </div>

      <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 lg:gap-6">
        <div
          v-for="ind in industriasExibidas"
          :key="ind.id"
          :title="ind.nome"
          class="bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col items-center text-center"
        >
          <div class="w-full p-4 flex items-center justify-center">
            <img v-if="LOGOS[ind.id]" :src="LOGOS[ind.id]" :alt="ind.nome" class="h-20 sm:h-24 lg:h-16 w-auto max-w-full object-contain" />
            <span v-else class="text-3xl">{{ ind.emoji }}</span>
          </div>
          <div class="flex flex-col sm:flex-row gap-2 px-4 pb-4 w-full">
            <router-link
              :to="{ path: `/industrias/${ind.id}/checklist`, query: preenchimento }"
              class="flex-1 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 text-center"
            >
              Checklist
            </router-link>
            <router-link
              :to="{ path: `/industrias/${ind.id}/dashboard` }"
              class="flex-1 text-xs font-semibold rounded-lg bg-gray-900 hover:bg-gray-700 text-white py-2 text-center"
            >
              Dashboard
            </router-link>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
