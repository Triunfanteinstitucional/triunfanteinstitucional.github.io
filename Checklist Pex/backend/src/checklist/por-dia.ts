/// Ritmo de preenchimento: quantos checklists foram respondidos em cada data de
/// visita. Todos os dashboards expõem esse recorte, por isso a contagem mora
/// aqui e não dentro de um service de indústria.
///
/// `data_visita` é `@db.Date` — o Prisma devolve meia-noite UTC, então o
/// `toISOString()` já entrega o dia certo, sem escorregar por fuso.
export function contarPorDia(
  submissoes: { data_visita: Date }[],
): { dia: string; total: number }[] {
  const mapa = new Map<string, number>();
  for (const s of submissoes) {
    if (!s.data_visita) continue;
    const dia = s.data_visita.toISOString().slice(0, 10);
    mapa.set(dia, (mapa.get(dia) ?? 0) + 1);
  }
  // mais recente primeiro — é o que o time olha ao abrir a tela
  return [...mapa.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([dia, total]) => ({ dia, total }));
}
