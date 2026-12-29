/// Geolocalização do promotor no envio da pesquisa: saber de qual loja a visita
/// saiu. Começou na Baly e virou padrão de todos os checklists — inclusive os
/// que têm tela própria (Mondelez, Condor, Mars, Red Bull, SC).
export type Geo = {
  latitude?: number
  longitude?: number
  precisaoM?: number
  geoErro?: string
}

/// Nunca rejeita: quando não dá para obter a posição, devolve o motivo em
/// `geoErro` e o envio segue. Travar o promotor em loja por causa de GPS sem
/// sinal custaria a visita inteira — a falha vira dado, não bloqueio.
export function obterLocalizacao(): Promise<Geo> {
  if (!('geolocation' in navigator)) {
    return Promise.resolve({ geoErro: 'Aparelho sem suporte a GPS' })
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(7)),
          longitude: Number(pos.coords.longitude.toFixed(7)),
          precisaoM: pos.coords.accuracy ? Math.round(pos.coords.accuracy) : undefined,
        }),
      (err) => {
        const motivo =
          err.code === err.PERMISSION_DENIED
            ? 'Permissão de localização negada'
            : err.code === err.POSITION_UNAVAILABLE
              ? 'Localização indisponível (sem sinal de GPS)'
              : err.code === err.TIMEOUT
                ? 'Tempo esgotado ao buscar a localização'
                : 'Falha ao obter a localização'
        resolve({ geoErro: motivo })
      },
      // 15s é o suficiente para o GPS do celular fixar dentro de uma loja;
      // aceita posição de até 1 min para não esperar um fix novo à toa.
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    )
  })
}
