import { Type } from 'class-transformer';
import { GeoDto } from '../../checklist/geo';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ScSectionRespostaDto {
  @IsString()
  key!: string;

  @IsBoolean()
  resposta!: boolean;
}

export class CreateScSubmissaoDto extends GeoDto {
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

  /// mapa nomeProduto -> presente (true/false)
  @IsObject()
  presencas!: Record<string, boolean>;

  /// só preenchido quando canal === 'SUPERETTE'
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScSectionRespostaDto)
  sections?: ScSectionRespostaDto[];
}
