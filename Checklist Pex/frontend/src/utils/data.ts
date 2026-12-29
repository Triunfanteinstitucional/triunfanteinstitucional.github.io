/**
 * Formata a data de uma visita (dd/mm/aaaa) SEM converter fuso.
 *
 * `data_visita` é uma coluna `date` no Postgres, então a API devolve
 * "2026-08-04T00:00:00.000Z" — meia-noite UTC. Passar isso por
 * `new Date(iso).toLocaleDateString('pt-BR')` mostra 03/08, porque em
 * São Paulo (UTC-3) aquele instante é 21h do dia anterior.
 *
 * Como o que interessa é o dia civil da visita, e não um instante no tempo,
 * lemos os componentes direto da string.
 */
export function formatarDataBr(iso: string | Date | null | undefined): string {
  if (!iso) return '—'
  const texto = typeof iso === 'string' ? iso : iso.toISOString()
  const m = texto.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[3]}/${m[2]}/${m[1]}`
  // formato inesperado: cai no comportamento padrão em vez de quebrar a tela
  const d = new Date(texto)
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR')
}
