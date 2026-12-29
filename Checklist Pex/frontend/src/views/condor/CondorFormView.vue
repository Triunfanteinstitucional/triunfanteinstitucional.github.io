<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../../api/client'
import { obterLocalizacao } from '../../utils/geolocalizacao'
import { FILIAIS } from '../../constants/filiais'
import { lerPreenchimentoUrl } from '../../utils/parametrosUrl'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Dropdown from 'primevue/dropdown'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import RadioButton from 'primevue/radiobutton'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'

interface Pergunta { id: number; texto: string; pts: number }
interface MixOpcao { id: number; label: string }
interface Categoria {
  id: string
  nome: string
  perguntas: Pergunta[]
  pontoExtra: Pergunta
  mixOpcoes: MixOpcao[]
  espacoGondola: { label: string; pts: number }
  clipStrip: { labels: [string, string, string]; pts: [number, number, number] }
}

const IMAGEM_CATEGORIA: Record<string, string> = {
  limpeza: '/condor-planograma-limpeza.png',
  higiene: '/condor-planograma-higiene.png',
  infantil: '/condor-planograma-infantil.png',
  beleza: '/condor-planograma-beleza.png',
}

const router = useRouter()
const route = useRoute()
const toast = useToast()

const categorias = ref<Categoria[]>([])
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

const respostas = ref<Record<number, boolean | undefined>>({})
const mixSelecionado = ref<Record<number, boolean>>({})
const frentesConcorrente = ref<Record<string, number | null>>({})
const frentesCondor = ref<Record<string, number | null>>({})
const clipStrip = ref<Record<string, number | undefined>>({})

onMounted(async () => {
  carregando.value = true
  erro.value = false
  try {
    const { data: res } = await api.get('/condor/categorias')
    categorias.value = res.categorias
  } catch {
    erro.value = true
  } finally {
    carregando.value = false
  }
})

function marcar(perguntaId: number, valor: boolean) {
  respostas.value[perguntaId] = valor
}

function formatarData(d: Date) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

async function enviar() {
  if (!colaborador.value || !filial.value || !cliente.value) {
    toast.add({ severity: 'warn', summary: 'Preencha todos os campos', life: 3000 })
    return
  }

  const respostasPayload: { perguntaId: number; perguntaTexto: string; resposta: boolean }[] = []
  for (const cat of categorias.value) {
    for (const p of [...cat.perguntas, cat.pontoExtra]) {
      if (respostas.value[p.id] !== undefined) {
        respostasPayload.push({ perguntaId: p.id, perguntaTexto: p.texto, resposta: respostas.value[p.id] as boolean })
      }
    }
  }

  const mixSelecionadoPayload: { id: number; label: string }[] = []
  for (const cat of categorias.value) {
    for (const opt of cat.mixOpcoes) {
      if (mixSelecionado.value[opt.id]) mixSelecionadoPayload.push({ id: opt.id, label: opt.label })
    }
  }

  const espacoGondolaPayload = categorias.value
    .filter((cat) => frentesConcorrente.value[cat.id] != null || frentesCondor.value[cat.id] != null)
    .map((cat) => ({
      categoriaId: cat.id,
      frentesConcorrente: frentesConcorrente.value[cat.id] ?? 0,
      frentesCondor: frentesCondor.value[cat.id] ?? 0,
    }))

  const clipStripPayload = categorias.value
    .filter((cat) => clipStrip.value[cat.id] !== undefined)
    .map((cat) => ({ categoriaId: cat.id, nivel: clipStrip.value[cat.id] as number }))

  if (respostasPayload.length === 0) {
    toast.add({ severity: 'warn', summary: 'Responda ao menos uma pergunta', life: 3000 })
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

    await api.post('/condor/submissoes', {
      colaborador: colaborador.value,
      filial: filial.value,
      cliente: cliente.value,
      dataVisita: formatarData(new Date()),
      respostas: respostasPayload,
      mixSelecionado: mixSelecionadoPayload,
      espacoGondola: espacoGondolaPayload,
      clipStrip: clipStripPayload,
      ...geo,
    })
    toast.add({ severity: 'success', summary: 'Checklist enviado com sucesso!', life: 3000 })
    respostas.value = {}
    mixSelecionado.value = {}
    frentesConcorrente.value = {}
    frentesCondor.value = {}
    clipStrip.value = {}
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
        <h1 class="text-lg font-bold truncate">Condor</h1>
        <p class="text-xs opacity-70">Preenchimento de visita</p>
      </div>
      <Button label="Voltar" severity="secondary" text @click="router.push('/')" />
    </header>

    <main class="max-w-2xl mx-auto p-4" v-if="!carregando">
      <div v-if="erro" class="text-center text-red-500 py-20 px-4">
        Não foi possível carregar os dados. Tente novamente mais tarde.
      </div>

      <template v-else>
      <div class="bg-white rounded-2xl shadow-sm p-5 mb-4 flex flex-col gap-3">
        <h2 class="font-bold text-sm border-b pb-2">Identificação</h2>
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

      <div v-for="cat in categorias" :key="cat.id" class="bg-white rounded-2xl shadow-sm p-5 mb-4">
        <h2 class="font-bold text-sm border-b pb-2 mb-3">{{ cat.nome }}</h2>
        <img v-if="IMAGEM_CATEGORIA[cat.id]" :src="IMAGEM_CATEGORIA[cat.id]" class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 mb-4" />

        <div v-for="p in cat.perguntas" :key="p.id" class="flex items-center gap-3 py-2 border-b">
          <span class="text-sm flex-1">{{ p.texto }}</span>
          <div class="flex gap-2 shrink-0">
            <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="respostas[p.id] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(p.id, true)">SIM</button>
            <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="respostas[p.id] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(p.id, false)">NÃO</button>
          </div>
        </div>

        <div class="mt-3">
          <div class="text-xs font-bold text-gray-500 uppercase mb-2">Mix Categorias Foco</div>
          <div class="flex flex-wrap gap-3">
            <label v-for="opt in cat.mixOpcoes" :key="opt.id" class="flex items-center gap-1.5 text-xs text-gray-600">
              <Checkbox v-model="mixSelecionado[opt.id]" :binary="true" />
              {{ opt.label }}
            </label>
          </div>
        </div>

        <div class="mt-3">
          <div class="text-xs font-bold text-gray-500 uppercase mb-2">Espaço em Gôndola — {{ cat.espacoGondola.label }}</div>
          <div class="grid grid-cols-2 gap-2">
            <div class="flex flex-col gap-0.5 min-w-0">
              <label class="text-[11px] text-gray-400">Frentes concorrente</label>
              <InputNumber v-model="frentesConcorrente[cat.id]" size="small" class="w-full" inputClass="w-full" />
            </div>
            <div class="flex flex-col gap-0.5 min-w-0">
              <label class="text-[11px] text-gray-400">Frentes Condor</label>
              <InputNumber v-model="frentesCondor[cat.id]" size="small" class="w-full" inputClass="w-full" />
            </div>
          </div>
        </div>

        <div class="mt-3">
          <div class="text-xs font-bold text-gray-500 uppercase mb-2">Merchandising / Clip Strip</div>
          <div class="flex flex-col gap-1.5">
            <label v-for="(label, i) in cat.clipStrip.labels" :key="i" class="flex items-center gap-1.5 text-xs text-gray-600">
              <RadioButton v-model="clipStrip[cat.id]" :value="i" :name="`clipstrip-${cat.id}`" />
              {{ label }}
            </label>
          </div>
        </div>

        <div class="flex items-center gap-3 py-2 border-t mt-3">
          <span class="text-sm flex-1 font-semibold">{{ cat.pontoExtra.texto }}</span>
          <div class="flex gap-2 shrink-0">
            <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="respostas[cat.pontoExtra.id] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(cat.pontoExtra.id, true)">SIM</button>
            <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="respostas[cat.pontoExtra.id] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'" @click="marcar(cat.pontoExtra.id, false)">NÃO</button>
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
