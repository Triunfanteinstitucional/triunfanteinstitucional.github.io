<script setup lang="ts">
/// Planilha detalhada da pesquisa em Excel — o formato nasceu na Baly e vale
/// para todas as indústrias, inclusive as que têm dashboard próprio.
/// `params` são os filtros já aplicados no dashboard: a planilha acompanha.
import { ref } from 'vue'
import Button from 'primevue/button'
import api from '../api/client'
import type { IndustriaDetalhe } from '../types'
import { gerarPlanilhaBombril, type SubmissaoBruta } from '../utils/planilhaBombril'

const props = defineProps<{
  slug: string
  params?: Record<string, unknown>
}>()

const baixando = ref(false)
const aviso = ref('')

async function baixar() {
  baixando.value = true
  aviso.value = ''
  try {
    const [{ data: industria }, { data: subs }] = await Promise.all([
      api.get<IndustriaDetalhe>(`/industrias/${props.slug}`),
      api.get<SubmissaoBruta[]>(`/industrias/${props.slug}/submissoes`, { params: props.params ?? {} }),
    ])
    if (!subs.length) {
      aviso.value = 'Nenhuma visita no filtro atual.'
      return
    }
    gerarPlanilhaBombril(industria, subs)
  } catch {
    aviso.value = 'Não foi possível gerar a planilha.'
  } finally {
    baixando.value = false
  }
}
</script>

<template>
  <div class="bg-white rounded-2xl shadow-sm p-5 mb-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="min-w-0">
        <h2 class="font-bold text-sm mb-1">📗 Planilha detalhada da pesquisa</h2>
        <p class="text-xs text-gray-400">
          Excel com Resumo, Por Cliente, Por Família, Cliente x Família, Por Canal e Itens
          (linha a linha, com preço), mais a aba Localização com o
          link do Google Maps de cada visita. Respeita os filtros aplicados acima.
        </p>
        <p v-if="aviso" class="text-xs font-semibold text-red-500 mt-1">{{ aviso }}</p>
      </div>
      <Button icon="pi pi-download" label="Baixar Excel" size="small" :loading="baixando" @click="baixar" />
    </div>
  </div>
</template>
