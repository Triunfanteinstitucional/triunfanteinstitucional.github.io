<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../../api/client'
import { obterLocalizacao } from '../../utils/geolocalizacao'
import { FILIAIS } from '../../constants/filiais'
import { lerPreenchimentoUrl } from '../../utils/parametrosUrl'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Button from 'primevue/button'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'

interface Section { key: string; pergunta: string; imagem: string }

const router = useRouter()
const route = useRoute()
const toast = useToast()

const canais = ref<Record<string, string[]>>({})
const sections = ref<Section[]>([])
const canalSelecionado = ref<string | null>(null)
const carregando = ref(true)
const enviando = ref(false)
const erro = ref(false)

/// Filial, vendedor e cliente podem vir prontos na URL
/// (?filial=TSJ&vendedor=Fulano&cliente=Mercado X). O campo que chegar assim
/// não é mostrado no formulário — o promotor abre o link já identificado.
const daUrl = computed(() => lerPreenchimentoUrl(route.query))

const colaborador = ref(daUrl.value.vendedor)
const filial = ref(daUrl.value.filial)
const cliente = ref(daUrl.value.cliente)
/// A data da visita é sempre o dia do preenchimento; não há campo para editar.
const presencas = ref<Record<string, boolean | undefined>>({})
const sectionRespostas = ref<Record<string, boolean | undefined>>({})
const imagemZoom = ref<string | null>(null)

onMounted(async () => {
  carregando.value = true
  erro.value = false
  try {
    const { data: res } = await api.get('/sc/canais')
    canais.value = res.canais
    sections.value = res.sections
  } catch {
    erro.value = true
  } finally {
    carregando.value = false
  }
})

function selecionarCanal(nome: string) {
  canalSelecionado.value = nome
  presencas.value = {}
  sectionRespostas.value = {}
}

function marcar(nome: string, valor: boolean) {
  presencas.value[nome] = valor
}

function marcarSection(key: string, valor: boolean) {
  sectionRespostas.value[key] = valor
}

function formatarData(d: Date) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

async function enviar() {
  if (!canalSelecionado.value || !colaborador.value || !filial.value || !cliente.value) {
    toast.add({ severity: 'warn', summary: 'Preencha todos os campos', life: 3000 })
    return
  }

  const presencasPayload: Record<string, boolean> = {}
  for (const [k, v] of Object.entries(presencas.value)) if (v !== undefined) presencasPayload[k] = v

  const sectionsPayload = Object.entries(sectionRespostas.value)
    .filter(([, v]) => v !== undefined)
    .map(([key, resposta]) => ({ key, resposta: resposta as boolean }))

  enviando.value = true
  try {
    /// A coordenada do promotor no envio comprova em que loja a visita foi
    /// feita. Falha de GPS não trava o envio — vai o motivo no lugar.
    const geo = await obterLocalizacao()
    if (geo.geoErro) {
      toast.add({
        severity: 'warn',
        summary: 'Enviando sem localização',
        detail: geo.geoErro,
        life: 5000,
      })
    }

    await api.post('/sc/submissoes', {
      colaborador: colaborador.value,
      filial: filial.value,
      cliente: cliente.value,
      canal: canalSelecionado.value,
      dataVisita: formatarData(new Date()),
      presencas: presencasPayload,
      sections: canalSelecionado.value === 'SUPERETTE' ? sectionsPayload : undefined,
      ...geo,
    })
    toast.add({ severity: 'success', summary: 'Checklist enviado com sucesso!', life: 3000 })
    presencas.value = {}
    sectionRespostas.value = {}
    cliente.value = daUrl.value.cliente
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
        <h1 class="text-base sm:text-lg font-bold truncate">SC Johnson</h1>
        <p class="text-xs opacity-70">Preenchimento de visita</p>
      </div>
      <Button label="Voltar" severity="secondary" text @click="router.push('/')" />
    </header>

    <main class="max-w-2xl mx-auto p-4" v-if="!carregando">
      <div v-if="erro" class="text-center text-red-500 py-20 px-4">
        Não foi possível carregar os dados. Tente novamente mais tarde.
      </div>

      <div v-else-if="!canalSelecionado" class="bg-white rounded-2xl shadow-sm p-5 mb-4">
        <h2 class="font-bold text-sm border-b pb-2 mb-3">Selecione o canal</h2>
        <div class="grid grid-cols-2 gap-3">
          <button
            v-for="nome in Object.keys(canais)"
            :key="nome"
            type="button"
            class="bg-white rounded-2xl shadow-sm p-5 text-sm font-bold text-gray-700 hover:bg-gray-50"
            @click="selecionarCanal(nome)"
          >
            {{ nome }}
          </button>
        </div>
      </div>

      <template v-else>
        <div class="bg-white rounded-2xl shadow-sm p-5 mb-4 flex flex-col gap-3">
          <div class="flex items-center justify-between border-b pb-2">
            <h2 class="font-bold text-sm">{{ canalSelecionado }}</h2>
            <button type="button" class="text-xs text-blue-600 font-semibold" @click="canalSelecionado = null">Trocar canal</button>
          </div>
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
            <Dropdown v-else v-model="filial" :options="FILIAIS" placeholder="Selecione a filial" />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-xs font-semibold text-gray-500">Cliente</label>
            <InputText v-if="daUrl.cliente" :model-value="cliente" disabled />
            <InputText v-else v-model="cliente" placeholder="Nome do cliente / loja" />
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm p-5 mb-4">
          <h2 class="font-bold text-sm border-b pb-2 mb-3">Produtos</h2>
          <div v-for="nome in canais[canalSelecionado]" :key="nome" class="flex items-center gap-3 py-2 border-b last:border-none">
            <span class="text-sm flex-1">{{ nome }}</span>
            <div class="flex gap-2 shrink-0">
              <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="presencas[nome] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(nome, true)">SIM</button>
              <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="presencas[nome] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(nome, false)">NÃO</button>
            </div>
          </div>
        </div>

        <template v-if="canalSelecionado === 'SUPERETTE'">
          <div v-for="s in sections" :key="s.key" class="bg-white rounded-2xl shadow-sm p-5 mb-4">
            <img :src="s.imagem" class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 mb-3 cursor-zoom-in" @click="imagemZoom = s.imagem" />
            <div class="flex items-center gap-3">
              <span class="text-sm flex-1 font-semibold">{{ s.pergunta }}</span>
              <div class="flex gap-2 shrink-0">
                <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="sectionRespostas[s.key] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'" @click="marcarSection(s.key, true)">SIM</button>
                <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="sectionRespostas[s.key] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'" @click="marcarSection(s.key, false)">NÃO</button>
              </div>
            </div>
          </div>
        </template>

        <Button label="Enviar Checklist" class="w-full" :loading="enviando" @click="enviar" />
        <!-- avisa antes de o navegador pedir a permissão, senão o pop-up surge
             do nada no meio do envio e o promotor tende a negar -->
        <p class="text-xs text-gray-500 flex items-start gap-1.5 mt-3">
          <i class="pi pi-map-marker text-blue-600 mt-0.5" />
          <span>
            Ao enviar, o app registra a <strong>localização da loja</strong>. O celular vai pedir
            permissão — toque em <strong>Permitir</strong>. Se o GPS falhar, a pesquisa é enviada
            do mesmo jeito.
          </span>
        </p>
      </template>
    </main>

    <div v-if="imagemZoom" class="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4" @click="imagemZoom = null">
      <img :src="imagemZoom" class="max-w-full max-h-full object-contain" />
    </div>
  </div>
</template>
