import { IsEnum, IsInt, IsString, IsUUID, Length, Max, Min, ValidateIf } from 'class-validator';
import { MAX_QUANTITY, Trim } from '../common/validation';
export class MovementDto {
  @IsUUID() productId!: string;
  @IsEnum({ ENTRY:'ENTRY', EXIT:'EXIT', ADJUSTMENT:'ADJUSTMENT' }) type!: 'ENTRY'|'EXIT'|'ADJUSTMENT';
  @IsInt() @Min(0) @Max(MAX_QUANTITY) quantity!: number;
  // Ajustes absolutos exigem o saldo observado, para detectar tela desatualizada.
  @ValidateIf(dto=>dto.type==='ADJUSTMENT'||dto.expectedQuantity!==undefined)
  @IsInt() @Min(0) @Max(MAX_QUANTITY) expectedQuantity?:number;
  @Trim() @IsString() @Length(1,500) reason!: string;
}
