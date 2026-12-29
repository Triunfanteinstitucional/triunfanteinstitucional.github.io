import { Type } from 'class-transformer';
import { GeoDto } from '../../checklist/geo';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ColgateRespostaDto {
  @IsNumber()
  perguntaId!: number;

  @IsString()
  perguntaTexto!: string;

  @IsBoolean()
  resposta!: boolean;
}

export class ColgatePrecoDto {
  @IsString()
  nome!: string;

  @IsNumber()
  valor!: number;
}

export class CreateColgateSubmissaoDto extends GeoDto {
  @IsString()
  colaborador!: string;

  @IsString()
  filial!: string;

  @IsString()
  cliente!: string;

  @IsDateString()
  dataVisita!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ColgateRespostaDto)
  respostas!: ColgateRespostaDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ColgatePrecoDto)
  precos?: ColgatePrecoDto[];

  @IsOptional()
  @IsNumber()
  pontoExtraQtd?: number;

  @IsOptional()
  @IsString()
  pontoExtraProduto?: string;
}
