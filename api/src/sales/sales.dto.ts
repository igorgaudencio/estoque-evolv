import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsString, IsUUID, Length, Matches, Max, Min, ValidateNested } from 'class-validator';
import { OptionalField as IsOptional } from '../common/validation';
import { Type } from 'class-transformer';
import { MAX_QUANTITY, MONEY_PATTERN, Trim } from '../common/validation';
export class ItemDto {
  @IsUUID() productId!: string;
  @IsInt() @Min(1) @Max(MAX_QUANTITY) quantity!: number;
  @IsString() @Matches(MONEY_PATTERN,{message:'Informe um valor monetário com até duas casas decimais.'}) unitPrice!: string;
}
export class SaleDto {
  @Trim() @IsString() @Length(1,200) buyer!: string;
  @IsOptional() @Trim() @IsString() @Length(0,2000) notes?: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({each:true}) @Type(()=>ItemDto) items!: ItemDto[];
}
