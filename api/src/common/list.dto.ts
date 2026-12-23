import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';
import { Trim } from './validation';
export class PageQuery {
  @Type(()=>Number) @IsInt() @Min(0) @Max(1000000) offset=0;
}
export class ProductQuery extends PageQuery {
  @IsOptional() @Trim() @IsString() @Length(0,60) color?:string;
  @IsOptional() @Trim() @IsString() @Length(0,30) size?:string;
  @IsOptional() @Trim() @IsString() @Length(0,100) search?:string;
}
export class MovementQuery extends PageQuery {
  @IsOptional() @IsUUID() productId?:string;
}
