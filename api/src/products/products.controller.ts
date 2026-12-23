import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../common/security';
import { ProductDto, UpdateProductDto } from './products.dto';
import { ProductQuery } from '../common/list.dto';
import { ProductsService } from './products.service';
@Controller('products') @UseGuards(AuthGuard)
export class ProductsController {
  constructor(private products:ProductsService) {}
  @Get() list(@Query() query:ProductQuery){return this.products.list(query.search,query.offset,query.color,query.size);}
  @Get('filters') filters(){return this.products.filters();}
  @Get(':id') get(@Param('id',ParseUUIDPipe) id:string){return this.products.get(id);}
  @Post() create(@Body() dto:ProductDto,@CurrentUser() user:{id:string}){return this.products.create(dto,user.id);}
  @Patch(':id') update(@Param('id',ParseUUIDPipe) id:string,@Body() dto:UpdateProductDto,@CurrentUser() user:{id:string}){return this.products.update(id,dto,user.id);}
}
