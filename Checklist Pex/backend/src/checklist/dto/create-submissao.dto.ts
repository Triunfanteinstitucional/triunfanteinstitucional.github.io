import { Type } from 'class-transformer';
import { GeoDto } from '../geo';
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

export class ItemPresencaDto {
  @IsString()
  item!: string;

  @IsBoolean()
  presente!: boolean;

  @IsOptional()
  @IsNumber()
  preco?: number;
}

/** Resposta por marca (Marcas Próprias): planograma correto? material implementado? */
export class RespostaMarcaDto {
  @IsString()
  marca!: string;

  /** "planograma" | "material" */
  @IsString()
  pergunta!: string;

  @IsOptional()
  @IsBoolean()
  resposta?: boolean;

  /** URL da foto (proxy /api/fotos/:id) quando a resposta é SIM */
  @IsOptional()
  @IsString()
  fotoUrl?: string;
}

export class CreateSubmissaoDto extends GeoDto {
  @IsString()
  canal!: string;

  @IsString()
  filial!: string;

  @IsString()
  cliente!: string;

  @IsString()
  colaborador!: string;

  @IsDateString()
  dataVisita!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemPresencaDto)
  itens!: ItemPresencaDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RespostaMarcaDto)
  respostasMarca?: RespostaMarcaDto[];

}
