// Config só para rodar o app na máquina local. Duas coisas que o dev normal
// não faz:
//
//   1. aponta a API para PRODUÇÃO, porque o Postgres (54.233.18.237:5432) não
//      aceita conexão fora do servidor — então o backend local não sobe;
//   2. serve a FERRERO a partir do seed local (backend/prisma/seed-ferrero.js),
//      que ainda não foi para o banco. Assim dá para navegar a indústria nova
//      antes de gravar qualquer coisa em produção.
//
//   npm run dev -- --config vite.config.localhost.ts
//
// O vite.config.ts original continua intacto e é o que vale no build e no
// deploy. Pode apagar este arquivo quando a Ferrero estiver no banco.
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const PRODUCAO = 'https://checklist-pex.drivetriunfante-locomotiva.com.br'
const require = createRequire(import.meta.url)
const seed = require('../backend/prisma/seed-ferrero.js')

/** Monta a resposta de /api/industrias/ferrero a partir do seed. */
function ferreroDetalhe() {
  const produtos = seed.montarProdutos().map((p: Record<string, unknown>, i: number) => ({
    id: i + 1,
    nome: p.nome,
    categoria: p.categoria,
    imagemUrl: null,
    canalCodigo: p.canalCodigo,
    nivel: p.nivel,
    obrigatorio: p.obrigatorio,
    ordem: p.ordem,
  }))
  return {
    ...seed.INDUSTRIA,
    ativo: true,
    produtos,
    canais: seed.CANAIS.map(([codigo, nome]: [string, string], i: number) => ({
      id: i + 1,
      codigo,
      nome,
      ordem: i + 1,
    })),
    referenciasVisuais: Object.entries(seed.ESPACO).map(
      ([canal, [arquivo, texto]]: [string, [string, string]], i: number) => ({
        id: i + 1,
        categoria: 'GÔNDOLA',
        canalCodigo: canal,
        nivel: null,
        imagemUrl: `/ferrero/${arquivo}.png`,
        texto,
        ordem: i,
      }),
    ),
  }
}

/** Intercepta só o que é da Ferrero; o resto segue para produção. */
function ferreroLocal(): Plugin {
  return {
    name: 'ferrero-local',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0]

        // imagens de espaço em gôndola renderizadas do PDF
        if (url.startsWith('/ferrero/')) {
          try {
            const arq = resolve(__dirname, '../backend/public', url.slice(1))
            res.setHeader('Content-Type', 'image/png')
            res.end(readFileSync(arq))
            return
          } catch {
            res.statusCode = 404
            res.end('imagem não encontrada: ' + url)
            return
          }
        }

        if (url === '/api/industrias/ferrero') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(ferreroDetalhe()))
          return
        }

        // a lista da home vem de produção; a Ferrero entra nela por aqui
        if (url === '/api/industrias') {
          fetch(`${PRODUCAO}/api/industrias`)
            .then((r) => r.json())
            .then((lista: Record<string, unknown>[]) => {
              const { produtos: _p, canais: _c, referenciasVisuais: _r, ...cab } = ferreroDetalhe()
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify([...lista, cab].sort((a, b) =>
                String(a.nome).localeCompare(String(b.nome), 'pt-BR'))))
            })
            .catch(() => {
              res.statusCode = 502
              res.end('[]')
            })
          return
        }

        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), ferreroLocal()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: PRODUCAO, changeOrigin: true, secure: true },
    },
  },
})
