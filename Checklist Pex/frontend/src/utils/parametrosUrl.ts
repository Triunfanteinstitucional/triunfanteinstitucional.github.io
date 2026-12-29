import type { LocationQuery, LocationQueryRaw } from 'vue-router'

/// Parâmetros que o app aceita na URL além do `id` (filtro da home).
/// Servem para o promotor abrir o link já com a visita identificada — o
/// roteirizador manda `?filial=TSJ&vendedor=Fulano&cliente=Mercado X` e o
/// checklist não pede nada disso de novo.
///
/// `vendedor` é o nome usado no link; dentro do app o campo se chama
/// `colaborador`, e o alias antigo continua valendo.
export type PreenchimentoUrl = {
  filial: string
  vendedor: string
  cliente: string
}

const ALIASES: Record<keyof PreenchimentoUrl, string[]> = {
  filial: ['filial'],
  vendedor: ['vendedor', 'colaborador'],
  cliente: ['cliente'],
}

function primeiroValor(query: LocationQuery, chaves: string[]): string {
  for (const chave of chaves) {
    const bruto = query[chave]
    const valor = Array.isArray(bruto) ? bruto[0] : bruto
    if (typeof valor === 'string' && valor.trim()) return valor.trim()
  }
  return ''
}

/// Lê os parâmetros de preenchimento da URL. Campo ausente ou vazio vira ''.
export function lerPreenchimentoUrl(query: LocationQuery): PreenchimentoUrl {
  return {
    filial: primeiroValor(query, ALIASES.filial),
    vendedor: primeiroValor(query, ALIASES.vendedor),
    cliente: primeiroValor(query, ALIASES.cliente),
  }
}

/// Só os parâmetros efetivamente informados, prontos para repassar adiante
/// (da home para o checklist, por exemplo).
export function repassarPreenchimento(query: LocationQuery): LocationQueryRaw {
  const p = lerPreenchimentoUrl(query)
  return Object.fromEntries(Object.entries(p).filter(([, v]) => v))
}
