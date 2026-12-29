import { Type } from 'class-transformer';
import { GeoDto } from '../../checklist/geo';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class PontoExtraRespostaDto {
  @IsOptional()
  @IsString()
  produto?: string;

  @IsOptional()
  @IsString()
  local?: string;
}

export class MondelezSecaoRespostaDto {
  @IsString()
  titulo!: string;

  @IsBoolean()
  mixCorreto!: boolean;

  /// resposta da pergunta de planograma (ordem de execução); só nas seções que têm
  @IsOptional()
  @IsBoolean()
  execucaoCorreto?: boolean;

  /// resposta da pergunta de share (espaço em loja); só nas seções que têm
  @IsOptional()
  @IsBoolean()
  espacoCorreto?: boolean;

  /// resumo em texto das medidas da calculadora de espaço (uma linha por segmento)
  @IsOptional()
  @IsString()
  medidasEspaco?: string;

  @IsArray()
  itensMarcados!: string[];

  /// produto e local de cada ponto extra (só na seção PONTO EXTRA, com SIM)
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PontoExtraRespostaDto)
  pontosExtras?: PontoExtraRespostaDto[];
}

export class CreateMondelezSubmissaoDto extends GeoDto {
  @IsString()
  colaborador!: string;

  @IsString()
  filial!: string;

  @IsString()
  cliente!: string;

  @IsString()
  canal!: string;

  @IsDateString()
  dataVisita!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => MondelezSecaoRespostaDto)
  secoes!: MondelezSecaoRespostaDto[];
}
