import { Type } from 'class-transformer';
import { GeoDto } from '../../checklist/geo';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNumber,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class CondorRespostaDto {
  @IsNumber()
  perguntaId!: number;

  @IsString()
  perguntaTexto!: string;

  @IsBoolean()
  resposta!: boolean;
}

export class CondorEspacoGondolaDto {
  @IsString()
  categoriaId!: string;

  @IsNumber()
  frentesConcorrente!: number;

  @IsNumber()
  frentesCondor!: number;
}

export class CondorClipStripDto {
  @IsString()
  categoriaId!: string;

  @IsInt()
  @Min(0)
  @Max(2)
  nivel!: number;
}

export class CondorMixSelecionadoDto {
  @IsInt()
  id!: number;

  @IsString()
  label!: string;
}

export class CreateCondorSubmissaoDto extends GeoDto {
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
  @Type(() => CondorRespostaDto)
  respostas!: CondorRespostaDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CondorMixSelecionadoDto)
  mixSelecionado!: CondorMixSelecionadoDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CondorEspacoGondolaDto)
  espacoGondola!: CondorEspacoGondolaDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CondorClipStripDto)
  clipStrip!: CondorClipStripDto[];
}
