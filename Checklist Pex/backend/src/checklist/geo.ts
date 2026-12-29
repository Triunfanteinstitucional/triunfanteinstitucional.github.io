import { IsNumber, IsOptional, IsString } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';

/// Geolocalização do promotor no envio: comprova de qual loja a visita saiu.
/// Todas as indústrias capturam — as que têm checklist próprio herdam estes
/// campos no DTO e chamam `gravarGeo` depois de criar a submissão.
/// Quando o navegador nega ou o GPS falha, vem só `geoErro` com o motivo e a
/// pesquisa é aceita do mesmo jeito, para não travar o time em loja.
export class GeoDto {
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  /// raio de incerteza em metros, como o navegador reporta
  @IsOptional()
  @IsNumber()
  precisaoM?: number;

  @IsOptional()
  @IsString()
  geoErro?: string;
}

/// Grava por SQL cru de propósito: o Prisma Client do servidor pode não conhecer
/// as colunas de geo, já que lá não roda `prisma generate`. Ver
/// prisma/migra-geolocalizacao.js. Falha aqui não derruba o envio — a visita já
/// está gravada e a coordenada é um extra.
export async function gravarGeo(
  prisma: PrismaService,
  submissaoId: number,
  geo: GeoDto,
) {
  const temGeo =
    geo.latitude !== undefined ||
    geo.longitude !== undefined ||
    geo.geoErro !== undefined;
  if (!temGeo) return;
  try {
    await prisma.$executeRaw`
      UPDATE submissoes SET
        latitude         = ${geo.latitude ?? null}::numeric,
        longitude        = ${geo.longitude ?? null}::numeric,
        precisao_m       = ${geo.precisaoM ?? null}::numeric,
        geo_erro         = ${geo.geoErro ?? null}::varchar,
        geo_capturado_em = NOW()
      WHERE id = ${submissaoId}
    `;
  } catch {
    // banco sem as colunas de geo: a submissão segue válida sem localização
  }
}
