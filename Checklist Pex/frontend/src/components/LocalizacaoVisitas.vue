<script setup lang="ts">
/// Onde o promotor estava ao enviar cada pesquisa. Vale para todas as
/// indústrias — as que têm dashboard próprio usam este mesmo bloco.
/// `params` são os filtros já aplicados no dashboard: a lista acompanha.
import { computed, ref, watch } from 'vue'
import api from '../api/client'
import { formatarDataBr } from '../utils/data'

type Visita = {
  cliente: string
  filial: string
  canal: string
  colaborador?: string | null
  dataVisita: string
  latitude?: number | null
  longitude?: number | null
  precisaoM?: number | null
  geoErro?: string | null
}

const props = defineProps<{
  slug: string
  params?: Record<string, unknown>
}>()

const visitas = ref<Visita[]>([])
const carregando = ref(false)
const verTodas = ref(false)
const RECORTE = 10

async function carregar() {
  carregando.value = true
  try {
    const { data } = await api.get<Visita[]>(`/industrias/${props.slug}/submissoes`, {
      params: props.params ?? {},
    })
    visitas.value = data
  } catch {
    visitas.value = []
  } finally {
    carregando.value = false
  }
}

watch(() => props.params, carregar, { immediate: true, deep: true })

const visiveis = computed(() => (verTodas.value ? visitas.value : visitas.value.slice(0, RECORTE)))
const comCoordenada = computed(
  () => visitas.value.filter((v) => v.latitude != null && v.longitude != null).length,
)
function linkMaps(v: Visita) {
  return `https://www.google.com/maps?q=${v.latitude},${v.longitude}`
}
</script>

<template>
  <div class="bg-white rounded-2xl shadow-sm p-5 mb-6">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
      <h2 class="font-bold text-sm">📍 Localização das visitas</h2>
      <span class="text-[11px] font-semibold text-gray-400">
        {{ comCoordenada }} de {{ visitas.length }} com coordenada
      </span>
    </div>
    <p class="text-xs text-gray-400 mb-3">
      Onde o promotor estava ao enviar a pesquisa. Respeita os filtros acima.
    </p>

    <div v-if="carregando" class="text-xs text-gray-400 py-4">Carregando localizações...</div>
    <div v-else-if="!visitas.length" class="text-xs text-gray-400 py-4">
      Nenhuma visita no filtro atual.
    </div>
    <div v-else class="flex flex-col divide-y">
      <div
        v-for="(v, i) in visiveis"
        :key="i"
        class="py-2 flex flex-wrap items-center justify-between gap-2"
      >
        <div class="min-w-0">
          <p class="text-xs font-bold text-gray-800 truncate">{{ v.cliente }}</p>
          <p class="text-[11px] text-gray-400 truncate">
            {{ formatarDataBr(v.dataVisita) }} · {{ v.filial }} · {{ v.canal }}
            <span v-if="v.colaborador"> · {{ v.colaborador }}</span>
          </p>
        </div>
        <a
          v-if="v.latitude != null && v.longitude != null"
          :href="linkMaps(v)"
          target="_blank"
          rel="noopener"
          class="text-[11px] font-bold text-blue-600 hover:underline shrink-0 flex items-center gap-1"
        >
          <i class="pi pi-map-marker" />
          Ver no mapa
          <span v-if="v.precisaoM" class="font-normal text-gray-400">±{{ v.precisaoM }}m</span>
        </a>
        <span v-else class="text-[11px] text-amber-600 font-semibold shrink-0">
          {{ v.geoErro ?? 'Sem localização' }}
        </span>
      </div>
    </div>

    <button
      v-if="visitas.length > RECORTE"
      type="button"
      class="mt-3 text-[11px] font-bold text-blue-600"
      @click="verTodas = !verTodas"
    >
      {{ verTodas ? 'Ver menos' : `Ver todas as ${visitas.length} visitas` }}
    </button>
  </div>
</template>
