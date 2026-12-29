<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../../api/client'
import { FILIAIS } from '../../constants/filiais'
import { lerPreenchimentoUrl } from '../../utils/parametrosUrl'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Dropdown from 'primevue/dropdown'
import Button from 'primevue/button'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'

interface Pergunta {
  id: number
  categoria: string
  texto: string
  precos?: string[]
}

const router = useRouter()
const route = useRoute()
const toast = useToast()

const perguntas = ref<Pergunta[]>([])
const categoriasLabel = ref<Record<string, string>>({})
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
const precos = ref<Record<string, number | null>>({})
const pontoExtraQtd = ref<number | null>(null)
const pontoExtraProduto = ref('')

/// fotos de referência originais do formulário Colgate (uma por categoria, exceto execução)
const IMAGEM_CATEGORIA: Record<string, string> = {
  oral: '/colgate1.jpg',
  pessoal: '/colgate2.png',
  limpeza: '/colgate3.png',
}

const categorias = computed(() => {
  const grupos = new Map<string, Pergunta[]>()
  for (const p of perguntas.value) {
    const lista = grupos.get(p.categoria) ?? []
    lista.push(p)
    grupos.set(p.categoria, lista)
  }
  return [...grupos.entries()].map(([categoria, lista]) => ({
    categoria,
    label: categoriasLabel.value[categoria] ?? categoria,
    imagem: IMAGEM_CATEGORIA[categoria],
    perguntas: lista,
  }))
})

onMounted(async () => {
  carregando.value = true
  erro.value = false
  try {
    const { data: res } = await api.get('/colgate/perguntas')
    perguntas.value = res.perguntas
    categoriasLabel.value = res.categorias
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

  const respostasPayload = Object.entries(respostas.value)
    .filter(([, v]) => v !== undefined)
    .map(([perguntaId, resposta]) => {
      const p = perguntas.value.find((x) => x.id === Number(perguntaId))
      return { perguntaId: Number(perguntaId), perguntaTexto: p?.texto ?? '', resposta: resposta as boolean }
    })

  if (respostasPayload.length === 0) {
    toast.add({ severity: 'warn', summary: 'Responda ao menos uma pergunta', life: 3000 })
    return
  }

  const precosPayload = Object.entries(precos.value)
    .filter(([, v]) => v !== null && v !== undefined)
    .map(([nome, valor]) => ({ nome, valor: valor as number }))

  enviando.value = true
  try {
    await api.post('/colgate/submissoes', {
      colaborador: colaborador.value,
      filial: filial.value,
      cliente: cliente.value,
      dataVisita: formatarData(new Date()),
      respostas: respostasPayload,
      precos: precosPayload,
      pontoExtraQtd: pontoExtraQtd.value ?? undefined,
      pontoExtraProduto: pontoExtraProduto.value || undefined,
    })
    toast.add({ severity: 'success', summary: 'Checklist enviado com sucesso!', life: 3000 })
    respostas.value = {}
    precos.value = {}
    pontoExtraQtd.value = null
    pontoExtraProduto.value = ''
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
        <h1 class="text-lg font-bold truncate">Colgate</h1>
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

      <div v-for="grupo in categorias" :key="grupo.categoria" class="bg-white rounded-2xl shadow-sm p-5 mb-4">
        <h2 class="font-bold text-sm border-b pb-2 mb-3">{{ grupo.label }}</h2>
        <img v-if="grupo.imagem" :src="grupo.imagem" class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 mb-4" />
        <div v-for="p in grupo.perguntas" :key="p.id" class="py-2 border-b last:border-none">
          <div class="flex items-center gap-3">
            <span class="text-sm flex-1">{{ p.texto }}</span>
            <div class="flex gap-2 shrink-0">
              <button
                type="button"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                :class="respostas[p.id] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'"
                @click="marcar(p.id, true)"
              >SIM</button>
              <button
                type="button"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                :class="respostas[p.id] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'"
                @click="marcar(p.id, false)"
              >NÃO</button>
            </div>
          </div>

          <div v-if="p.precos && respostas[p.id] === true" class="grid grid-cols-2 gap-2 mt-2">
            <div v-for="nomePreco in p.precos" :key="nomePreco" class="flex flex-col gap-0.5 min-w-0">
              <label class="text-[11px] text-gray-400">{{ nomePreco }}</label>
              <InputNumber v-model="precos[nomePreco]" mode="currency" currency="BRL" locale="pt-BR" size="small" class="w-full" inputClass="w-full" />
            </div>
          </div>

          <div v-if="p.id === 21 && respostas[p.id] === true" class="grid grid-cols-2 gap-2 mt-2">
            <div class="flex flex-col gap-0.5 min-w-0">
              <label class="text-[11px] text-gray-400">Quantidade</label>
              <InputNumber v-model="pontoExtraQtd" size="small" class="w-full" inputClass="w-full" />
            </div>
            <div class="flex flex-col gap-0.5 min-w-0">
              <label class="text-[11px] text-gray-400">Produto</label>
              <InputText v-model="pontoExtraProduto" size="small" class="w-full" />
            </div>
          </div>
        </div>
      </div>

      <Button label="Enviar Checklist" class="w-full" :loading="enviando" @click="enviar" />
      </template>
    </main>
  </div>
</template>
