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

interface RedBullProduto { nome: string; img: string }
interface RedBullCanal { id: string; nome: string; emoji: string; fixos: string[]; coringa: string[] }

const router = useRouter()
const route = useRoute()
const toast = useToast()

const produtos = ref<Record<string, RedBullProduto>>({})
const canais = ref<RedBullCanal[]>([])
const canalSelecionado = ref<RedBullCanal | null>(null)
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
/// A data da visita é sempre o dia do preenchimento; não há campo para editar.
const presencas = ref<Record<string, boolean | undefined>>({})

const itensCanal = computed(() => {
  if (!canalSelecionado.value) return { fixos: [], coringa: [] }
  return {
    fixos: canalSelecionado.value.fixos.map((k) => ({ key: k, ...produtos.value[k] })),
    coringa: canalSelecionado.value.coringa.map((k) => ({ key: k, ...produtos.value[k] })),
  }
})

onMounted(async () => {
  carregando.value = true
  erro.value = false
  try {
    const { data: res } = await api.get('/redbull/produtos')
    produtos.value = res.produtos
    canais.value = res.canais
  } catch {
    erro.value = true
  } finally {
    carregando.value = false
  }
})

function selecionarCanal(c: RedBullCanal) {
  canalSelecionado.value = c
  presencas.value = {}
}

function marcar(key: string, valor: boolean) {
  presencas.value[key] = valor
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

  if (Object.keys(presencasPayload).length === 0) {
    toast.add({ severity: 'warn', summary: 'Marque ao menos um item', life: 3000 })
    return
  }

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

    await api.post('/redbull/submissoes', {
      colaborador: colaborador.value,
      filial: filial.value,
      cliente: cliente.value,
      canal: canalSelecionado.value.id,
      dataVisita: formatarData(new Date()),
      presencas: presencasPayload,
      ...geo,
    })
    toast.add({ severity: 'success', summary: 'Checklist enviado com sucesso!', life: 3000 })
    presencas.value = {}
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
        <h1 class="text-lg font-bold truncate">Red Bull</h1>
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
            v-for="c in canais"
            :key="c.id"
            type="button"
            class="bg-white rounded-2xl shadow-sm p-5 text-sm font-bold text-gray-700 hover:bg-gray-50"
            @click="selecionarCanal(c)"
          >
            {{ c.nome }}
          </button>
        </div>
      </div>

      <template v-else>
        <div class="bg-white rounded-2xl shadow-sm p-5 mb-4 flex flex-col gap-3">
          <div class="flex items-center justify-between border-b pb-2">
            <h2 class="font-bold text-sm">{{ canalSelecionado.emoji }} {{ canalSelecionado.nome }}</h2>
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
          <h2 class="font-bold text-sm border-b pb-2 mb-3">Mix Fixo</h2>
          <div v-for="p in itensCanal.fixos" :key="p.key" class="flex items-center gap-3 py-2 border-b last:border-none">
            <img :src="p.img" class="w-12 h-12 object-contain rounded-md bg-gray-50 shrink-0" @error="($event.target as HTMLImageElement).style.visibility = 'hidden'" />
            <span class="text-sm flex-1">{{ p.nome }}</span>
            <div class="flex gap-2 shrink-0">
              <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="presencas[p.key] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(p.key, true)">SIM</button>
              <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="presencas[p.key] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(p.key, false)">NÃO</button>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm p-5 mb-4">
          <h2 class="font-bold text-sm border-b pb-2 mb-1">Mix Coringa</h2>
          <p class="text-xs text-gray-400 mb-3">Pelo menos 1 dos 2 sabores abaixo deve estar presente.</p>
          <div v-for="p in itensCanal.coringa" :key="p.key" class="flex items-center gap-3 py-2 border-b last:border-none">
            <img :src="p.img" class="w-12 h-12 object-contain rounded-md bg-gray-50 shrink-0" @error="($event.target as HTMLImageElement).style.visibility = 'hidden'" />
            <span class="text-sm flex-1">{{ p.nome }}</span>
            <div class="flex gap-2 shrink-0">
              <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="presencas[p.key] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(p.key, true)">SIM</button>
              <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="presencas[p.key] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(p.key, false)">NÃO</button>
            </div>
          </div>
        </div>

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
  </div>
</template>
