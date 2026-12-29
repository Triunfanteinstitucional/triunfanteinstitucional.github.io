import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('../views/HomeView.vue') },
    // A Colgate passou a usar o checklist genérico (catálogo de produtos do
    // Manual de Visita Q3'26). As telas próprias, baseadas em perguntas,
    // continuam no repositório para consulta do histórico antigo.
    { path: '/industrias/condor/checklist', name: 'condor-checklist', component: () => import('../views/condor/CondorFormView.vue') },
    { path: '/industrias/condor/dashboard', name: 'condor-dashboard', component: () => import('../views/condor/CondorDashboardView.vue') },
    { path: '/industrias/mars/checklist', name: 'mars-checklist', component: () => import('../views/mars/MarsChocoFormView.vue') },
    { path: '/industrias/mars/dashboard', name: 'mars-dashboard', component: () => import('../views/mars/MarsChocoDashboardView.vue') },
    { path: '/industrias/redbull/checklist', name: 'redbull-checklist', component: () => import('../views/redbull/RedBullFormView.vue') },
    { path: '/industrias/redbull/dashboard', name: 'redbull-dashboard', component: () => import('../views/redbull/RedBullDashboardView.vue') },
    { path: '/industrias/mondelez/checklist', name: 'mondelez-checklist', component: () => import('../views/mondelez/MondelezFormView.vue') },
    { path: '/industrias/mondelez/dashboard', name: 'mondelez-dashboard', component: () => import('../views/mondelez/MondelezDashboardView.vue') },
    { path: '/industrias/sc/checklist', name: 'sc-checklist', component: () => import('../views/sc/ScFormView.vue') },
    { path: '/industrias/sc/dashboard', name: 'sc-dashboard', component: () => import('../views/sc/SCDashboardView.vue') },
    { path: '/industrias/:slug/checklist', name: 'checklist', component: () => import('../views/ChecklistFormView.vue'), props: true },
    { path: '/industrias/:slug/dashboard', name: 'dashboard', component: () => import('../views/DashboardView.vue'), props: true },
  ],
})

// O filtro da home (/?id=1,2) e os dados da visita (?filial=&vendedor=&cliente=)
// valem para a sessão da aba: ao voltar do checklist ou dashboard por um link
// sem os parâmetros, eles são reaplicados.
const CHAVE_FILTRO = 'pex:filtro-home'
const CHAVE_PREENCHIMENTO = 'pex:preenchimento'
const PARAMS_PREENCHIMENTO = ['filial', 'vendedor', 'colaborador', 'cliente']

/// Guarda os parâmetros de preenchimento em qualquer rota, para que a home e o
/// checklist continuem enxergando o que veio no link original.
router.beforeEach((to) => {
  try {
    const vieram = Object.fromEntries(
      PARAMS_PREENCHIMENTO.map((k) => [k, to.query[k]]).filter(([, v]) => v != null),
    )
    if (Object.keys(vieram).length) {
      sessionStorage.setItem(CHAVE_PREENCHIMENTO, JSON.stringify(vieram))
      return
    }
    const salvo = sessionStorage.getItem(CHAVE_PREENCHIMENTO)
    if (salvo) {
      const q = JSON.parse(salvo)
      if (q && Object.keys(q).length) return { ...to, query: { ...to.query, ...q } }
    }
  } catch {
    // sessionStorage indisponível: segue sem os parâmetros
  }
})

router.beforeEach((to) => {
  if (to.name !== 'home') return
  try {
    if (to.query.id != null) {
      sessionStorage.setItem(CHAVE_FILTRO, JSON.stringify(to.query.id))
      return
    }
    const salvo = sessionStorage.getItem(CHAVE_FILTRO)
    if (salvo) return { ...to, query: { ...to.query, id: JSON.parse(salvo) } }
  } catch {
    // sessionStorage indisponível: segue sem filtro
  }
})

export default router
