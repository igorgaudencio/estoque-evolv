import { IsEnum, IsInt, IsString, Length, Matches, Max, Min } from 'class-validator';
import { OptionalField as IsOptional } from '../common/validation';
import { ProductStatus } from '@prisma/client';
import { MONEY_PATTERN, MAX_QUANTITY, Trim } from '../common/validation';
export class ProductDto {
  @Trim() @IsString() @Length(1,160) name!:string;
  @IsOptional() @Trim() @IsString() @Length(0,2000) description?:string;
  @IsOptional() @Trim() @IsString() @Length(0,60) color?:string;
  @IsOptional() @Trim() @IsString() @Length(0,30) size?:string;
  @IsString() @Matches(MONEY_PATTERN,{message:'Informe um valor monetário com até duas casas decimais.'}) cost!:string;
  @IsString() @Matches(MONEY_PATTERN,{message:'Informe um valor monetário com até duas casas decimais.'}) price!:string;
  @IsOptional() @IsInt() @Min(0) @Max(MAX_QUANTITY) lowStockThreshold?:number;
}
export class UpdateProductDto {
  @IsOptional() @Trim() @IsString() @Length(0,60) color?:string;
  @IsOptional() @Trim() @IsString() @Length(0,30) size?:string;
  @IsOptional() @Trim() @IsString() @Length(1,160) name?:string;
  @IsOptional() @Trim() @IsString() @Length(0,2000) description?:string;
  @IsOptional() @IsString() @Matches(MONEY_PATTERN,{message:'Informe um valor monetário com até duas casas decimais.'}) cost?:string;
  @IsOptional() @IsString() @Matches(MONEY_PATTERN,{message:'Informe um valor monetário com até duas casas decimais.'}) price?:string;
  @IsOptional() @IsEnum(ProductStatus) status?:ProductStatus;
  @IsOptional() @IsInt() @Min(0) @Max(MAX_QUANTITY) lowStockThreshold?:number;
}
