<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../../api/client'
import { obterLocalizacao } from '../../utils/geolocalizacao'
/// só estas filiais atendem Mondelez
const FILIAIS_MONDELEZ = ['TSJ', 'TCG', 'TBE']
import { lerPreenchimentoUrl } from '../../utils/parametrosUrl'
import CalculadoraEspaco from '../../components/CalculadoraEspaco.vue'
import { tabelaDaSecao } from '../../constants/mondelezEspaco'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'

interface Item { nome: string; nivel: 'prioritario' | 'inovacao' | 'recomendado' }
interface Secao {
  titulo: string
  pergunta: string
  itens: Item[]
  imagemMix?: string
  imagemExecucao?: string
  imagemEspaco?: string
  perguntaExecucao?: string
  perguntaEspaco?: string
  pontosExtras?: { quantidade: number; produtos: string[]; locais: string[] }
}
interface Canal { id: string; nome: string; secoes: Secao[] }

const NIVEL_LABEL: Record<string, string> = { prioritario: 'Prioritário', inovacao: 'Inovação', recomendado: 'Recomendado' }

const router = useRouter()
const route = useRoute()
const toast = useToast()

const canais = ref<Canal[]>([])
const canalSelecionado = ref<Canal | null>(null)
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
const imagemZoom = ref<string | null>(null)
/// tabela "Espaço em loja" mostrada nas seções do Indep (chave: canal|seção)
const IMAGEM_ESPACO_INDEP: Record<string, string> = {
  'indep|SORTIMENTO DE CHOCOLATES': '/mondelez/foto-4.png',
}

const mixCorreto = ref<Record<string, boolean | undefined>>({})
const execucaoCorreto = ref<Record<string, boolean | undefined>>({})
const espacoCorreto = ref<Record<string, boolean | undefined>>({})
/// resumo das medidas da calculadora por seção (texto) — vai junto no envio
const medidasEspaco = ref<Record<string, string | undefined>>({})
const itensMarcados = ref<Record<string, Record<string, boolean>>>({})
/// produto e local de cada ponto extra, por seção (só vale com SIM)
const pontosExtras = ref<Record<string, { produto?: string; local?: string }[]>>({})

function pontosDaSecao(s: Secao) {
  if (!pontosExtras.value[s.titulo])
    pontosExtras.value[s.titulo] = Array.from({ length: s.pontosExtras!.quantidade }, () => ({}))
  return pontosExtras.value[s.titulo]
}

/// O checklist vem resolvido para a região da filial (lista e imagens de
/// bebidas, salgadinhos só no Sul/SP), então é recarregado ao trocar a filial.
async function carregarCanais() {
  // só a primeira carga bloqueia a tela; a troca de filial recarrega por baixo
  if (!canais.value.length) carregando.value = true
  erro.value = false
  try {
    const { data: res } = await api.get('/mondelez/canais', { params: { filial: filial.value || undefined } })
    canais.value = res.canais
    const atual = canalSelecionado.value && canais.value.find((c) => c.id === canalSelecionado.value!.id)
    if (atual) selecionarCanal(atual)
  } catch {
    erro.value = true
  } finally {
    carregando.value = false
  }
}

onMounted(carregarCanais)
watch(filial, carregarCanais)

function selecionarCanal(c: Canal) {
  canalSelecionado.value = c
  mixCorreto.value = {}
  execucaoCorreto.value = {}
  espacoCorreto.value = {}
  medidasEspaco.value = {}
  pontosExtras.value = {}
  itensMarcados.value = {}
  for (const s of c.secoes) itensMarcados.value[s.titulo] = {}
}

function agruparPorNivel(itens: Item[]) {
  const grupos: Record<string, Item[]> = { prioritario: [], inovacao: [], recomendado: [] }
  for (const item of itens) grupos[item.nivel].push(item)
  return grupos
}

function marcarMix(titulo: string, valor: boolean) {
  mixCorreto.value[titulo] = valor
}

function marcarExecucao(titulo: string, valor: boolean) {
  execucaoCorreto.value[titulo] = valor
}

function marcarEspaco(titulo: string, valor: boolean) {
  espacoCorreto.value[titulo] = valor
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

  const secoesPayload = canalSelecionado.value.secoes.map((s) => ({
    titulo: s.titulo,
    mixCorreto: mixCorreto.value[s.titulo] ?? false,
    execucaoCorreto: s.perguntaExecucao ? (execucaoCorreto.value[s.titulo] ?? false) : undefined,
    espacoCorreto: s.perguntaEspaco ? (espacoCorreto.value[s.titulo] ?? false) : undefined,
    medidasEspaco: medidasEspaco.value[s.titulo],
    itensMarcados: Object.entries(itensMarcados.value[s.titulo] ?? {}).filter(([, v]) => v).map(([k]) => k),
    pontosExtras: s.pontosExtras && mixCorreto.value[s.titulo] ? pontosDaSecao(s) : undefined,
  }))

  const pontoIncompleto = canalSelecionado.value.secoes.some(
    (s) => s.pontosExtras && mixCorreto.value[s.titulo] && pontosDaSecao(s).some((p) => !p.produto || !p.local),
  )
  if (pontoIncompleto) {
    toast.add({ severity: 'warn', summary: 'Informe o produto e o local de cada ponto extra', life: 4000 })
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

    await api.post('/mondelez/submissoes', {
      colaborador: colaborador.value,
      filial: filial.value,
      cliente: cliente.value,
      canal: canalSelecionado.value.id,
      dataVisita: formatarData(new Date()),
      secoes: secoesPayload,
      ...geo,
    })
    toast.add({ severity: 'success', summary: 'Checklist enviado com sucesso!', life: 3000 })
    mixCorreto.value = {}
    execucaoCorreto.value = {}
    espacoCorreto.value = {}
  medidasEspaco.value = {}
    pontosExtras.value = {}
    itensMarcados.value = {}
    for (const s of canalSelecionado.value.secoes) itensMarcados.value[s.titulo] = {}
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
        <h1 class="text-lg font-bold truncate">Mondelez</h1>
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
            <h2 class="font-bold text-sm">{{ canalSelecionado.nome }}</h2>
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
            <Dropdown v-else v-model="filial" :options="FILIAIS_MONDELEZ" placeholder="Selecione a filial" />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-xs font-semibold text-gray-500">Cliente</label>
            <InputText v-if="daUrl.cliente" :model-value="cliente" disabled />
            <InputText v-else v-model="cliente" placeholder="Nome do cliente / loja" />
          </div>
        </div>

        <div v-if="!filial" class="bg-white rounded-2xl shadow-sm p-5 mb-4 text-sm text-gray-500 text-center">
          Selecione a filial para carregar o checklist da região.
        </div>
        <div v-for="s in filial ? canalSelecionado.secoes : []" :key="s.titulo" class="bg-white rounded-2xl shadow-sm p-5 mb-4">
          <h2 class="font-bold text-sm border-b pb-2 mb-3">{{ s.titulo }}</h2>

          <!-- 1. Sortimento: imagem + pergunta SIM/NÃO -->
          <img v-if="s.imagemMix" :src="s.imagemMix" class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 mb-2 cursor-zoom-in" @click="imagemZoom = s.imagemMix ?? null" />
          <div class="flex items-center gap-3 py-2 border-b mb-2">
            <span class="text-sm flex-1 font-semibold">{{ s.pergunta }}</span>
            <div class="flex gap-2 shrink-0">
              <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="mixCorreto[s.titulo] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'" @click="marcarMix(s.titulo, true)">SIM</button>
              <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="mixCorreto[s.titulo] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'" @click="marcarMix(s.titulo, false)">NÃO</button>
            </div>
          </div>

          <!-- ponto extra: com SIM, produto e local de cada ponto -->
          <template v-if="s.pontosExtras && mixCorreto[s.titulo] === true">
            <div v-for="(ponto, i) in pontosDaSecao(s)" :key="i" class="pt-3 mt-2 border-t flex flex-col gap-2">
              <span class="text-sm font-semibold text-gray-700">Qual produto está sendo utilizado no ponto extra {{ i + 1 }}?</span>
              <div class="flex flex-wrap gap-2">
                <button v-for="p in s.pontosExtras.produtos" :key="p" type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="ponto.produto === p ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-500 border-gray-300'" @click="ponto.produto = p">{{ p }}</button>
              </div>
              <span class="text-sm font-semibold text-gray-700">Onde está localizado o ponto extra {{ i + 1 }}?</span>
              <div class="flex flex-wrap gap-2">
                <button v-for="l in s.pontosExtras.locais" :key="l" type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="ponto.local === l ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-500 border-gray-300'" @click="ponto.local = l">{{ l }}</button>
              </div>
            </div>
          </template>

          <!-- 2. Itens do checklist -->
          <template v-for="(itensNivel, nivel) in agruparPorNivel(s.itens)" :key="nivel">
            <div v-if="itensNivel.length" class="text-xs font-bold text-gray-500 uppercase mt-2 mb-2">{{ NIVEL_LABEL[nivel] }}</div>
            <div v-for="item in itensNivel" :key="item.nome" class="flex items-center gap-2 py-1">
              <Checkbox v-model="itensMarcados[s.titulo][item.nome]" :binary="true" />
              <span class="text-sm text-gray-700">{{ item.nome }}</span>
            </div>
          </template>

          <!-- 3. Planograma / execução: imagem + pergunta SIM/NÃO -->
          <div v-if="s.perguntaExecucao" class="pt-3 mt-3 border-t">
            <img v-if="s.imagemExecucao" :src="s.imagemExecucao" class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 mb-2 cursor-zoom-in" @click="imagemZoom = s.imagemExecucao ?? null" />
            <div class="flex items-center gap-3 py-2">
              <span class="text-sm flex-1 font-semibold text-gray-700">{{ s.perguntaExecucao }}</span>
              <div class="flex gap-2 shrink-0">
                <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="execucaoCorreto[s.titulo] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'" @click="marcarExecucao(s.titulo, true)">SIM</button>
                <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="execucaoCorreto[s.titulo] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'" @click="marcarExecucao(s.titulo, false)">NÃO</button>
              </div>
            </div>
          </div>

          <!-- seções sem pergunta de espaço (Bares, Indep): calculadora só para conferência -->
          <div v-if="!s.perguntaEspaco && tabelaDaSecao(s.titulo)" class="pt-3 mt-3 border-t">
            <!-- Indep usa a tabela de espaço de chocolates do Super: mostra a mesma imagem -->
            <img v-if="IMAGEM_ESPACO_INDEP[`${canalSelecionado.id}|${s.titulo}`]" :src="IMAGEM_ESPACO_INDEP[`${canalSelecionado.id}|${s.titulo}`]" class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 mb-2 cursor-zoom-in" @click="imagemZoom = IMAGEM_ESPACO_INDEP[`${canalSelecionado.id}|${s.titulo}`]" />
            <CalculadoraEspaco :key="`${canalSelecionado.id}-${s.titulo}`" :tabela="tabelaDaSecao(s.titulo)!" :filial="filial" @medidas="(t) => (medidasEspaco[s.titulo] = t)" />
          </div>

          <!-- 4. Espaço em loja: imagem + pergunta SIM/NÃO -->
          <div v-if="s.perguntaEspaco" class="pt-3 mt-3 border-t">
            <img v-if="s.imagemEspaco" :src="s.imagemEspaco" class="w-full max-h-72 sm:max-h-96 object-contain rounded-lg bg-gray-50 mb-2 cursor-zoom-in" @click="imagemZoom = s.imagemEspaco ?? null" />
            <!-- a calculadora sugere o SIM/NÃO; o promotor ainda pode trocar -->
            <CalculadoraEspaco
              v-if="tabelaDaSecao(s.titulo)"
              :key="`${canalSelecionado.id}-${s.titulo}`"
              :tabela="tabelaDaSecao(s.titulo)!"
              :filial="filial"
              @resultado="(v) => (espacoCorreto[s.titulo] = v)"
              @medidas="(t) => (medidasEspaco[s.titulo] = t)"
            />
            <div class="flex items-center gap-3 py-2">
              <span class="text-sm flex-1 font-semibold text-gray-700">{{ s.perguntaEspaco }}</span>
              <div class="flex gap-2 shrink-0">
                <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="espacoCorreto[s.titulo] === true ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-500 border-gray-300'" @click="marcarEspaco(s.titulo, true)">SIM</button>
                <button type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border" :class="espacoCorreto[s.titulo] === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-500 border-gray-300'" @click="marcarEspaco(s.titulo, false)">NÃO</button>
              </div>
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

    <div v-if="imagemZoom" class="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4" @click="imagemZoom = null">
      <img :src="imagemZoom" class="max-w-full max-h-full object-contain" />
    </div>
  </div>
</template>
