import { GeoDto } from '../../checklist/geo';
import { IsDateString, IsObject, IsString } from 'class-validator';

export class CreateRedbullSubmissaoDto extends GeoDto {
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

  /// mapa produtoKey -> presente (true/false)
  @IsObject()
  presencas!: Record<string, boolean>;
}
