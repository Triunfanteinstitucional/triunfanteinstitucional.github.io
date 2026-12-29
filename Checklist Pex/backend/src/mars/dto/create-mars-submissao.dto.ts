import { Type } from 'class-transformer';
import { GeoDto } from '../../checklist/geo';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsString,
  ValidateNested,
} from 'class-validator';

export class MarsSecaoRespostaDto {
  @IsString()
  titulo!: string;

  @IsBoolean()
  mixCorreto!: boolean;

  @IsArray()
  itensMarcados!: string[];
}

export class CreateMarsSubmissaoDto extends GeoDto {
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
  @Type(() => MarsSecaoRespostaDto)
  secoes!: MarsSecaoRespostaDto[];
}
