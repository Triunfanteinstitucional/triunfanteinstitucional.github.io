import { IsOptional, IsString } from 'class-validator';

export class FiltrosSubmissaoDto {
  @IsOptional()
  @IsString()
  canal?: string;

  @IsOptional()
  @IsString()
  filial?: string;

  @IsOptional()
  @IsString()
  colaborador?: string;

  @IsOptional()
  @IsString()
  dataInicio?: string;

  @IsOptional()
  @IsString()
  dataFim?: string;
}
